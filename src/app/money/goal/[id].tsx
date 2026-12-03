import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useTheme } from '@/theme/ThemeProvider';
import { Amount, AmountInput, Button, Card, DateField, EmptyState, IconButton, Input, ListRow, Ring, Row, Screen, SectionTitle, Segmented, Txt } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { addContribution, deleteContribution, getGoal, listContributions } from '@/db/money';
import { formatDate, formatMonth, today } from '@/lib/dates';
import { goalProgress, monthlyNeeded } from '@/lib/finance';
import { formatMoney } from '@/lib/money';
import { bumpData, useMoneyFormat } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';

export default function GoalDetail() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const fmt = useMoneyFormat();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [mode, setMode] = useState<'add' | 'take'>('add');
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const [formKey, setFormKey] = useState(0);

  const { data } = useData(
    async (d) => {
      const [goal, items] = await Promise.all([getGoal(d, id), listContributions(d, id)]);
      return { goal, items };
    },
    [id]
  );
  const goal = data?.goal;
  if (!goal) return <Screen back title="Goal">{data ? <Txt>This goal no longer exists.</Txt> : null}</Screen>;
  const p = goalProgress(goal.saved, goal.target);
  const perMonth = monthlyNeeded(goal.saved, goal.target, goal.deadline);

  const save = async () => {
    if (amount <= 0) return notify('Add an amount');
    await addContribution(db, { goal_id: id, amount: mode === 'add' ? amount : -amount, date, note: note.trim() });
    bumpData();
    setAmount(0);
    setNote('');
    setFormKey((k) => k + 1);
  };

  const remove = async (cid: number) => {
    if (await confirm('Remove this entry?', 'The saved total will be updated.')) {
      await deleteContribution(db, cid);
      bumpData();
    }
  };

  return (
    <Screen
      back
      title={`${goal.emoji} ${goal.name}`}
      right={<IconButton icon="create-outline" label="Edit goal" onPress={() => router.push({ pathname: '/money/goal-form', params: { id: String(id) } })} />}
    >
      <Card style={{ alignItems: 'center', gap: 8 }}>
        <Ring fill={p.fill} size={140} stroke={14} color={goal.color}>
          <Txt v="h1">{Math.round(p.fill * 100)}%</Txt>
        </Ring>
        <Amount value={goal.saved} v="hero" />
        <Txt v="small">saved of {formatMoney(goal.target, fmt)}</Txt>
        <Txt v="body" color={c.textSoft} center>
          {p.done
            ? 'You did it! Time to celebrate 🎉'
            : goal.deadline
              ? `Save about ${formatMoney(perMonth ?? 0, fmt)} a month to reach it by ${formatMonth(goal.deadline.slice(0, 7))}.`
              : `${formatMoney(p.left, fmt)} to go. You’ve got this.`}
        </Txt>
      </Card>

      <Card style={{ gap: 12 }} key={formKey}>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { key: 'add', label: 'Put money in', color: c.income },
            { key: 'take', label: 'Take some out', color: c.expense },
          ]}
        />
        <AmountInput value={amount} onChange={setAmount} />
        <DateField value={date} onChange={(d) => d && setDate(d)} />
        <Input value={note} onChangeText={setNote} placeholder="Note (optional)" />
        <Button label={mode === 'add' ? 'Add to goal' : 'Take out'} icon="checkmark" onPress={save} />
        <Txt v="small" center>
          Goals track what you’ve set aside. They don’t move money between your accounts.
        </Txt>
      </Card>

      <SectionTitle title="History" />
      {data.items.length === 0 ? (
        <EmptyState emoji="🌱" title="No savings yet" line="Your first deposit is the hardest. Start small." />
      ) : (
        <Card style={{ paddingVertical: 4 }}>
          {data.items.map((it) => (
            <ListRow
              key={it.id}
              emoji={it.amount >= 0 ? '🪙' : '↩️'}
              emojiBg={it.amount >= 0 ? c.incomeSoft : c.expenseSoft}
              title={it.amount >= 0 ? 'Saved' : 'Took out'}
              subtitle={[formatDate(it.date), it.note].filter(Boolean).join(' · ')}
              right={
                <Row gap={6}>
                  <Amount value={Math.abs(it.amount)} kind={it.amount >= 0 ? 'income' : 'expense'} />
                  <IconButton icon="close" label="Remove entry" onPress={() => remove(it.id)} />
                </Row>
              }
            />
          ))}
        </Card>
      )}
    </Screen>
  );
}
