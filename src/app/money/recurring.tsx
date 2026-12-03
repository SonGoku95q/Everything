import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useTheme } from '@/theme/ThemeProvider';
import { Amount, AmountInput, Button, Card, Chip, ChipRow, DateField, EmptyState, FAB, Field, Pill, Row, Screen, SectionTitle, Txt } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { listAccounts, listRecurring, markRecurringDone, skipRecurringThisMonth, type Recurring } from '@/db/money';
import { formatMonth, monthKey, today } from '@/lib/dates';
import { recurringStatus } from '@/lib/finance';
import { formatMoney } from '@/lib/money';
import { bumpData, useMoneyFormat } from '@/lib/store';
import { notify } from '@/lib/confirm';

const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

export default function RecurringScreen() {
  const { c } = useTheme();
  const fmt = useMoneyFormat();
  const { data } = useData(async (db) => {
    const [items, accounts] = await Promise.all([listRecurring(db), listAccounts(db)]);
    return { items, accounts };
  });
  const items = data?.items ?? [];
  const salaries = items.filter((r) => r.is_salary);
  const others = items.filter((r) => !r.is_salary);
  const monthlyIn = items.filter((r) => r.active && r.kind === 'income').reduce((s, r) => s + r.amount, 0);
  const monthlyOut = items.filter((r) => r.active && r.kind === 'expense').reduce((s, r) => s + r.amount, 0);

  return (
    <View style={{ flex: 1 }}>
      <Screen back title="Salary & bills" subtitle="Things that happen every month">
        <Card tint={c.accentSoft} style={{ gap: 6 }}>
          <Txt v="small">Each month, after fixed bills</Txt>
          <Amount value={monthlyIn - monthlyOut} v="hero" kind={monthlyIn - monthlyOut < 0 ? 'expense' : 'neutral'} />
          <Txt v="small">
            {formatMoney(monthlyIn, fmt)} coming in · {formatMoney(monthlyOut, fmt)} in bills
          </Txt>
        </Card>

        {data && items.length === 0 && (
          <EmptyState
            emoji="💰"
            title="Add your salary"
            line="Add each salary (office, company) and regular bills like rent or internet. On payday you’ll get a nudge to mark it received."
            action={{ label: 'Add salary', onPress: () => router.push({ pathname: '/money/recurring-form', params: { salary: '1' } }) }}
          />
        )}

        {salaries.length > 0 && <SectionTitle title="Salaries" />}
        {salaries.map((r) => (
          <RecurringCard key={r.id} item={r} accounts={data?.accounts ?? []} />
        ))}
        {others.length > 0 && <SectionTitle title="Monthly bills & income" />}
        {others.map((r) => (
          <RecurringCard key={r.id} item={r} accounts={data?.accounts ?? []} />
        ))}
      </Screen>
      <FAB label="Add salary or bill" onPress={() => router.push('/money/recurring-form')} />
    </View>
  );
}

function RecurringCard({ item: r, accounts }: { item: Recurring; accounts: { id: number; name: string; emoji: string }[] }) {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const status = recurringStatus(r.day_of_month, r.last_done_month);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(r.amount);
  const [accountId, setAccountId] = useState<number | null>(r.account_id ?? accounts[0]?.id ?? null);
  const [date, setDate] = useState(today());
  const income = r.kind === 'income';

  const confirmDone = async () => {
    if (!accountId) return notify('Pick an account');
    if (amount <= 0) return notify('Add the amount');
    await markRecurringDone(db, r, { amount, accountId, date });
    bumpData();
    setOpen(false);
  };

  const skip = async () => {
    await skipRecurringThisMonth(db, r.id, monthKey(today()));
    bumpData();
    setOpen(false);
  };

  const pill =
    !r.active ? (
      <Pill label="PAUSED" color={c.muted} bg={c.cardAlt} />
    ) : status.kind === 'paid' ? (
      <Pill label={income ? 'RECEIVED ✓' : 'PAID ✓'} color={c.income} bg={c.incomeSoft} />
    ) : status.kind === 'due' ? (
      <Pill label={status.daysLate === 0 ? 'DUE TODAY' : `DUE ${status.daysLate}D AGO`} color={c.warn} bg={c.warnSoft} />
    ) : (
      <Pill label={`IN ${status.daysLeft} DAYS`} color={c.textSoft} bg={c.cardAlt} />
    );

  return (
    <Card style={{ gap: 10, opacity: r.active ? 1 : 0.6 }} onPress={open ? undefined : () => router.push({ pathname: '/money/recurring-form', params: { id: String(r.id) } })}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Txt v="h3">
            {r.is_salary ? '💰' : r.category_emoji ?? (income ? '💵' : '🧾')} {r.title}
          </Txt>
          <Txt v="small">
            Every month on the {ordinal(r.day_of_month)}
            {r.account_name ? ` · ${r.account_name}` : ''}
          </Txt>
        </View>
        <Amount value={r.amount} kind={r.kind} />
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        {pill}
        {r.active && status.kind !== 'paid' && !open && (
          <Button small variant="soft" label={income ? 'Mark received' : 'Mark paid'} icon="checkmark" onPress={() => setOpen(true)} />
        )}
      </Row>
      {open && (
        <View style={{ gap: 10 }}>
          <Txt v="small">
            {income ? 'Did the full amount arrive? Change it if it was different this month.' : 'How much did you pay?'}
          </Txt>
          <AmountInput value={amount} onChange={setAmount} />
          <Field label={income ? 'Into account' : 'Paid from'}>
            <ChipRow>
              {accounts.map((a) => (
                <Chip key={a.id} emoji={a.emoji} label={a.name} selected={accountId === a.id} onPress={() => setAccountId(a.id)} />
              ))}
            </ChipRow>
          </Field>
          <Field label="Date">
            <DateField value={date} onChange={(d) => d && setDate(d)} />
          </Field>
          <Row gap={8}>
            <Button small label="Skip this month" variant="ghost" onPress={skip} style={{ flex: 1 }} />
            <Button small label="Save" icon="checkmark" onPress={confirmDone} style={{ flex: 1 }} />
          </Row>
          <Button small label="Cancel" variant="ghost" onPress={() => setOpen(false)} />
        </View>
      )}
      {status.kind === 'paid' && r.last_done_month && (
        <Txt v="small">Done for {formatMonth(r.last_done_month)}.</Txt>
      )}
    </Card>
  );
}
