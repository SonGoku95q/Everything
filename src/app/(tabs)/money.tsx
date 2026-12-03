import { useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { router, type Href } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/typography';
import { Amount, Card, EmptyState, FAB, IconButton, ProgressBar, Row, SectionTitle, Screen, Txt } from '@/components/ui';
import { CategoryBreakdown, MonthBars } from '@/components/charts';
import { TxRow } from '@/components/TxRow';
import { useData } from '@/hooks/useData';
import { addMonths, formatMonth, monthKey, today } from '@/lib/dates';
import { budgetStatus } from '@/lib/finance';
import { formatMoney } from '@/lib/money';
import { useMoneyFormat } from '@/lib/store';
import {
  listBudgets,
  listGoals,
  listLoans,
  listRecurring,
  listTransactions,
  monthTotals,
  monthlyHistory,
  spendingByCategory,
  totalBalance,
} from '@/db/money';

export default function Money() {
  const { c } = useTheme();
  const fmt = useMoneyFormat();
  const { width } = useWindowDimensions();
  const [month, setMonth] = useState(monthKey(today()));
  const isCurrent = month === monthKey(today());

  const { data } = useData(
    async (db) => {
      const [totals, balance, byCat, history, budgets, recent, loans, recurring, goals] = await Promise.all([
        monthTotals(db, month),
        totalBalance(db),
        spendingByCategory(db, month),
        monthlyHistory(db, 6, `${month}-01`),
        listBudgets(db, month),
        listTransactions(db, { month, limit: 5 }),
        listLoans(db),
        listRecurring(db),
        listGoals(db),
      ]);
      const open = loans.filter((l) => !l.settled);
      const iOwe = open.filter((l) => l.direction === 'borrowed').reduce((s, l) => s + l.principal - l.paid, 0);
      const owedToMe = open.filter((l) => l.direction === 'lent').reduce((s, l) => s + l.principal - l.paid, 0);
      const salary = recurring.filter((r) => r.active && r.is_salary).reduce((s, r) => s + r.amount, 0);
      const budgetLimit = budgets.reduce((s, b) => s + b.monthly_limit, 0);
      const budgetSpent = budgets.reduce((s, b) => s + b.spent, 0);
      return { totals, balance, byCat, history, budgets, recent, iOwe, owedToMe, salary, goals, budgetLimit, budgetSpent };
    },
    [month]
  );

  const tiles: { emoji: string; title: string; line: string; href: Href }[] = [
    { emoji: '🧾', title: 'Transactions', line: 'Every rupee in and out', href: { pathname: '/money/transactions', params: { month } } },
    { emoji: '🏦', title: 'Accounts', line: formatMoney(data?.balance ?? 0, fmt, { compact: true }), href: '/money/accounts' },
    {
      emoji: '🎯',
      title: 'Budgets',
      line: !data?.budgetLimit
        ? 'Set monthly limits'
        : data.budgetSpent > data.budgetLimit
          ? `${formatMoney(data.budgetSpent - data.budgetLimit, fmt, { compact: true })} over`
          : `${formatMoney(data.budgetLimit - data.budgetSpent, fmt, { compact: true })} left`,
      href: '/money/budgets',
    },
    {
      emoji: '🤝',
      title: 'Borrow & lend',
      line: data && (data.iOwe || data.owedToMe) ? `Owe ${formatMoney(data.iOwe, fmt, { compact: true })} · Owed ${formatMoney(data.owedToMe, fmt, { compact: true })}` : 'Loans & debts',
      href: '/money/loans',
    },
    { emoji: '💰', title: 'Salary & bills', line: data?.salary ? `${formatMoney(data.salary, fmt, { compact: true })}/mo salary` : 'Paydays & monthly bills', href: '/money/recurring' },
    { emoji: '🐷', title: 'Savings goals', line: data?.goals.length ? `${data.goals.length} goal${data.goals.length > 1 ? 's' : ''}` : 'Save for something', href: '/money/goals' },
  ];

  return (
    <View style={{ flex: 1 }}>
      <Screen
        title="Money"
        right={
          <Row gap={6}>
            <IconButton icon="chevron-back" label="Previous month" onPress={() => setMonth(addMonths(month, -1))} />
            <IconButton icon="chevron-forward" label="Next month" onPress={() => setMonth(addMonths(month, 1))} />
          </Row>
        }
      >
        <Card style={{ gap: 12 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt v="tiny">{formatMonth(month).toUpperCase()}</Txt>
            {!isCurrent && (
              <Pressable hitSlop={10} onPress={() => setMonth(monthKey(today()))}>
                <Txt v="small" color={c.accent} style={{ fontFamily: fonts.bodyBold }}>
                  Back to this month
                </Txt>
              </Pressable>
            )}
          </Row>
          <View>
            <Txt v="small">Left after spending</Txt>
            <Amount value={data?.totals.net ?? 0} v="hero" kind={(data?.totals.net ?? 0) < 0 ? 'expense' : 'neutral'} />
          </View>
          <Row gap={12}>
            <View style={{ flex: 1, backgroundColor: c.incomeSoft, borderRadius: 14, padding: 12 }}>
              <Txt v="small">Came in</Txt>
              <Amount value={data?.totals.income ?? 0} kind="income" />
            </View>
            <View style={{ flex: 1, backgroundColor: c.expenseSoft, borderRadius: 14, padding: 12 }}>
              <Txt v="small">Went out</Txt>
              <Amount value={data?.totals.expense ?? 0} kind="expense" />
            </View>
          </Row>
          {data && data.budgetLimit > 0 && (
            <View style={{ gap: 6 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt v="small">Budgets used</Txt>
                <Txt v="small">
                  {formatMoney(data.budgetSpent, fmt)} of {formatMoney(data.budgetLimit, fmt)}
                </Txt>
              </Row>
              <ProgressBar
                fill={budgetStatus(data.budgetSpent, data.budgetLimit).fill}
                color={{ ok: c.income, warn: c.warn, over: c.expense }[budgetStatus(data.budgetSpent, data.budgetLimit).level]}
              />
            </View>
          )}
        </Card>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {tiles.map((t) => (
            <Card key={t.title} onPress={() => router.push(t.href)} style={{ width: (width - 32 - 10) / 2, gap: 4, padding: 14 }}>
              <Text style={{ fontSize: 24 }}>{t.emoji}</Text>
              <Txt v="h3">{t.title}</Txt>
              <Txt v="small" numberOfLines={1}>
                {t.line}
              </Txt>
            </Card>
          ))}
        </View>

        <SectionTitle title="Where it went" />
        {data && data.byCat.length > 0 ? (
          <Card>
            <CategoryBreakdown rows={data.byCat} />
          </Card>
        ) : (
          <EmptyState emoji="🌾" title="No spending recorded" line={`Nothing spent in ${formatMonth(month)} yet.`} />
        )}

        <SectionTitle title="Last 6 months" />
        <Card>{data && <MonthBars data={data.history} width={width - 32 - 32} />}</Card>

        <SectionTitle title="Recent" action={{ label: 'See all', onPress: () => router.push({ pathname: '/money/transactions', params: { month } }) }} />
        {data && data.recent.length > 0 ? (
          <Card style={{ paddingVertical: 6 }}>
            {data.recent.map((t) => (
              <TxRow key={t.id} tx={t} />
            ))}
          </Card>
        ) : (
          <EmptyState
            emoji="🪙"
            title="No transactions yet"
            line="Tap + to log your first income or expense."
          />
        )}
      </Screen>
      <FAB label="Add transaction" onPress={() => router.push({ pathname: '/money/transaction-form', params: { kind: 'expense' } })} />
    </View>
  );
}
