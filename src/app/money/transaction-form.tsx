import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { goBack } from '@/lib/nav';
import { useTheme } from '@/theme/ThemeProvider';
import { AmountInput, Button, Chip, ChipRow, DateField, Field, Input, Row, Screen, Segmented, Txt } from '@/components/ui';
import { deleteTransaction, getTransaction, listAccounts, listCategories, saveTransaction, type TxKind } from '@/db/money';
import { useData } from '@/hooks/useData';
import { today } from '@/lib/dates';
import { bumpData } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';

export default function TransactionForm() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id?: string; kind?: TxKind; accountId?: string }>();
  const editingId = params.id ? Number(params.id) : undefined;

  const [loaded, setLoaded] = useState(!editingId);
  const [missing, setMissing] = useState(false);
  const [kind, setKind] = useState<TxKind>(params.kind ?? 'expense');
  const [amount, setAmount] = useState(0);
  const [pickedAccountId, setAccountId] = useState<number | null>(params.accountId ? Number(params.accountId) : null);
  const [toAccountId, setToAccountId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const lists = useData(async (d) => {
    const [accounts, categories] = await Promise.all([listAccounts(d), listCategories(d)]);
    return { accounts, categories };
  }).data;
  const accounts = lists?.accounts ?? [];
  const categories = lists?.categories ?? [];

  // New entries default to the first account until another is picked.
  const accountId = pickedAccountId ?? (editingId ? null : accounts[0]?.id ?? null);

  useEffect(() => {
    (async () => {
      if (editingId) {
        const t = await getTransaction(db, editingId);
        if (t) {
          setKind(t.kind);
          setAmount(t.amount);
          setAccountId(t.account_id);
          setToAccountId(t.to_account_id);
          setCategoryId(t.category_id);
          setDate(t.date);
          setNote(t.note);
        }
        setMissing(!t);
      setLoaded(true);
      }
    })();
  }, [db, editingId]);

  const cats = categories.filter((x) => x.kind === (kind === 'income' ? 'income' : 'expense'));

  const save = async () => {
    if (amount <= 0) return notify('Add an amount', 'How much was it?');
    if (!accountId) return notify('Pick an account', 'Which account did the money go through?');
    if (kind === 'transfer' && (!toAccountId || toAccountId === accountId)) return notify('Pick where it went', 'Choose a different account to move the money to.');
    await saveTransaction(db, { id: editingId, kind, amount, account_id: accountId, to_account_id: toAccountId, category_id: categoryId, date, note: note.trim() });
    bumpData();
    goBack();
  };

  const remove = async () => {
    if (!editingId) return;
    if (await confirm('Delete this transaction?', 'It will be removed from your history and balances.')) {
      await deleteTransaction(db, editingId);
      bumpData();
      goBack();
    }
  };

  if (!loaded) return <Screen back title="Transaction"><Txt>Loading…</Txt></Screen>;
  if (missing) return <Screen back title="Transaction"><Txt>This transaction no longer exists.</Txt></Screen>;

  return (
    <Screen back title={editingId ? 'Edit transaction' : 'New transaction'} padBottom={60}>
      <Segmented
        value={kind}
        onChange={(k) => {
          setKind(k);
          setCategoryId(null);
        }}
        options={[
          { key: 'expense', label: 'Expense', color: c.expense },
          { key: 'income', label: 'Income', color: c.income },
          { key: 'transfer', label: 'Transfer', color: c.text },
        ]}
      />
      <AmountInput value={amount} onChange={setAmount} autoFocus={!editingId} key={loaded ? 'ready' : 'loading'} />

      <Field label={kind === 'transfer' ? 'From account' : kind === 'income' ? 'Into account' : 'Paid from'}>
        <ChipRow>
          {accounts.map((a) => (
            <Chip key={a.id} emoji={a.emoji} label={a.name} selected={accountId === a.id} onPress={() => setAccountId(a.id)} />
          ))}
          <Chip label="+ Account" onPress={() => router.push('/money/account-form')} />
        </ChipRow>
      </Field>

      {kind === 'transfer' ? (
        <Field label="To account">
          <ChipRow>
            {accounts
              .filter((a) => a.id !== accountId)
              .map((a) => (
                <Chip key={a.id} emoji={a.emoji} label={a.name} selected={toAccountId === a.id} onPress={() => setToAccountId(a.id)} />
              ))}
          </ChipRow>
        </Field>
      ) : (
        <Field label="Category">
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            {cats.map((cat) => (
              <Chip
                key={cat.id}
                emoji={cat.emoji}
                label={cat.name}
                selected={categoryId === cat.id}
                onPress={() => setCategoryId(categoryId === cat.id ? null : cat.id)}
              />
            ))}
          </Row>
        </Field>
      )}

      <Field label="Date">
        <DateField value={date} onChange={(d) => d && setDate(d)} />
      </Field>

      <Field label="Note">
        <Input value={note} onChangeText={setNote} placeholder={kind === 'income' ? 'e.g. December salary' : 'e.g. Weekly groceries'} />
      </Field>

      <Button label={editingId ? 'Save changes' : 'Save'} icon="checkmark" onPress={save} style={{ marginTop: 8 }} />
      {editingId ? <Button label="Delete" variant="danger" icon="trash-outline" onPress={remove} /> : null}
    </Screen>
  );
}
