import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useTheme } from '@/theme/ThemeProvider';
import { AmountInput, Button, Card, Chip, EmptyState, Field, IconButton, ProgressBar, Row, Screen, SectionTitle, Txt } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { deleteBudget, listBudgets, listCategories, saveBudget, type Budget } from '@/db/money';
import { addMonths, daysInMonth, formatMonth, monthKey, today } from '@/lib/dates';
import { budgetStatus } from '@/lib/finance';
import { formatMoney } from '@/lib/money';
import { bumpData, useMoneyFormat } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';

export default function Budgets() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const fmt = useMoneyFormat();
  const [month, setMonth] = useState(monthKey(today()));
  const [formOpen, setFormOpen] = useState(false);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [limit, setLimit] = useState(0);
  const [formKey, setFormKey] = useState(0);

  const { data } = useData(
    async (d) => {
      const [budgets, categories] = await Promise.all([listBudgets(d, month), listCategories(d, 'expense')]);
      return { budgets, categories };
    },
    [month]
  );

  const budgets = data?.budgets ?? [];
  const totalLimit = budgets.reduce((s, b) => s + b.monthly_limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const overall = budgetStatus(totalSpent, totalLimit);
  const isCurrent = month === monthKey(today());
  const [y, m] = month.split('-').map(Number);
  const daysLeft = isCurrent ? daysInMonth(y, m) - Number(today().slice(8)) + 1 : 0;

  const openForm = (b?: Budget) => {
    setCategoryId(b?.category_id ?? null);
    setLimit(b?.monthly_limit ?? 0);
    setFormKey((k) => k + 1);
    setFormOpen(true);
  };

  const save = async () => {
    if (!categoryId) return notify('Pick a category');
    if (limit <= 0) return notify('Set a monthly limit');
    await saveBudget(db, categoryId, limit);
    bumpData();
    setFormOpen(false);
  };

  const remove = async (b: Budget) => {
    if (await confirm(`Remove the ${b.category_name} budget?`, 'Your transactions are not affected.', 'Remove')) {
      await deleteBudget(db, b.id);
      bumpData();
    }
  };

  const levelColor = (l: 'ok' | 'warn' | 'over') => ({ ok: c.income, warn: c.warn, over: c.expense })[l];

  return (
    <Screen
      back
      title="Budgets"
      subtitle={formatMonth(month)}
      right={
        <Row gap={6}>
          <IconButton icon="chevron-back" label="Previous month" onPress={() => setMonth(addMonths(month, -1))} />
          <IconButton icon="chevron-forward" label="Next month" onPress={() => setMonth(addMonths(month, 1))} />
        </Row>
      }
    >
      {totalLimit > 0 && (
        <Card tint={c.accentSoft} style={{ gap: 8 }}>
          <Txt v="small">{overall.left >= 0 ? 'You can still spend' : 'Over budget by'}</Txt>
          <Txt v="hero" color={overall.left >= 0 ? c.text : c.expense}>
            {formatMoney(Math.abs(overall.left), fmt)}
          </Txt>
          <ProgressBar fill={overall.fill} color={levelColor(overall.level)} height={10} />
          <Txt v="small">
            {formatMoney(totalSpent, fmt)} of {formatMoney(totalLimit, fmt)} used
            {isCurrent && overall.left > 0 ? ` · about ${formatMoney(Math.floor(overall.left / daysLeft), fmt)} a day for ${daysLeft} days` : ''}
          </Txt>
        </Card>
      )}

      {formOpen ? (
        <Card style={{ gap: 12 }} key={formKey}>
          <Field label="Category">
            <Row gap={8} style={{ flexWrap: 'wrap' }}>
              {(data?.categories ?? []).map((cat) => (
                <Chip key={cat.id} emoji={cat.emoji} label={cat.name} selected={categoryId === cat.id} onPress={() => setCategoryId(cat.id)} />
              ))}
            </Row>
          </Field>
          <Field label="Monthly limit">
            <AmountInput value={limit} onChange={setLimit} />
          </Field>
          <Row gap={8}>
            <Button label="Cancel" variant="ghost" onPress={() => setFormOpen(false)} style={{ flex: 1 }} />
            <Button label="Save" icon="checkmark" onPress={save} style={{ flex: 1 }} />
          </Row>
        </Card>
      ) : (
        <Button label="Add or change a budget" icon="add" variant="soft" onPress={() => openForm()} />
      )}

      {data && budgets.length === 0 && !formOpen && (
        <EmptyState emoji="🎯" title="No budgets yet" line="Give categories like Groceries or Eating out a monthly limit. You’ll see how much is left as you spend." />
      )}

      {budgets.length > 0 && <SectionTitle title="By category" />}
      {budgets.map((b) => {
        const s = budgetStatus(b.spent, b.monthly_limit);
        return (
          <Card key={b.id} onPress={() => openForm(b)} style={{ gap: 8 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt v="bodyStrong" style={{ flex: 1 }}>
                {b.category_emoji} {b.category_name}
              </Txt>
              <IconButton icon="close" label={`Remove ${b.category_name} budget`} onPress={() => remove(b)} />
            </Row>
            <ProgressBar fill={s.fill} color={levelColor(s.level)} />
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt v="small">
                {formatMoney(b.spent, fmt)} / {formatMoney(b.monthly_limit, fmt)}
              </Txt>
              <Txt v="small" color={levelColor(s.level)} style={{ fontFamily: 'Nunito_700Bold' }}>
                {s.left >= 0 ? `${formatMoney(s.left, fmt)} left` : `${formatMoney(-s.left, fmt)} over`}
              </Txt>
            </Row>
          </Card>
        );
      })}
      <View style={{ height: 8 }} />
      <Button label="Manage categories" variant="ghost" icon="pricetags-outline" onPress={() => router.push('/money/categories')} />
    </Screen>
  );
}
