import { router } from 'expo-router';
import type { Transaction } from '@/db/money';
import { relativeDay } from '@/lib/dates';
import { useTheme } from '@/theme/ThemeProvider';
import { Amount, ListRow } from './ui';

export function TxRow({ tx, showDate = true }: { tx: Transaction; showDate?: boolean }) {
  const { c } = useTheme();
  const title =
    tx.kind === 'transfer'
      ? `${tx.account_name} → ${tx.to_account_name ?? '?'}`
      : tx.note || tx.category_name || (tx.kind === 'income' ? 'Income' : 'Expense');
  const parts: string[] = [];
  if (tx.kind !== 'transfer') {
    if (tx.note && tx.category_name) parts.push(tx.category_name);
    parts.push(tx.account_name);
  } else if (tx.note) parts.push(tx.note);
  if (showDate) parts.push(relativeDay(tx.date));
  return (
    <ListRow
      emoji={tx.kind === 'transfer' ? '🔁' : tx.category_emoji ?? (tx.kind === 'income' ? '💰' : '🧾')}
      emojiBg={tx.kind === 'income' ? c.incomeSoft : tx.kind === 'expense' ? c.expenseSoft : c.cardAlt}
      title={title}
      subtitle={parts.join(' · ')}
      right={<Amount value={tx.amount} kind={tx.kind} sign />}
      onPress={() => router.push({ pathname: '/money/transaction-form', params: { id: String(tx.id) } })}
    />
  );
}
