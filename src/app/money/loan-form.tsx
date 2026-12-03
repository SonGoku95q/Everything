import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { goBack } from '@/lib/nav';
import { useTheme } from '@/theme/ThemeProvider';
import { AmountInput, Button, Chip, ChipRow, DateField, Field, Input, Screen, Segmented, Txt } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { getLoan, listAccounts, saveLoan } from '@/db/money';
import type { LoanDirection } from '@/lib/finance';
import { today } from '@/lib/dates';
import { syncLoanReminder } from '@/lib/reminders';
import { bumpData, useApp, useMoneyFormat } from '@/lib/store';
import { notify } from '@/lib/confirm';

export default function LoanForm() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const fmt = useMoneyFormat();
  const remind = useApp((s) => s.settings.moneyReminders);
  const params = useLocalSearchParams<{ id?: string; direction?: LoanDirection }>();
  const editingId = params.id ? Number(params.id) : undefined;
  const [loaded, setLoaded] = useState(!editingId);
  const [missing, setMissing] = useState(false);
  const [direction, setDirection] = useState<LoanDirection>(params.direction ?? 'borrowed');
  const [person, setPerson] = useState('');
  const [principal, setPrincipal] = useState(0);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [date, setDate] = useState(today());
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const accounts = useData((d) => listAccounts(d)).data ?? [];

  useEffect(() => {
    if (!editingId) return;
    getLoan(db, editingId).then((l) => {
      if (l) {
        setDirection(l.direction);
        setPerson(l.person);
        setPrincipal(l.principal);
        setAccountId(l.account_id);
        setDate(l.date);
        setDueDate(l.due_date);
        setNote(l.note);
      }
      setMissing(!l);
      setLoaded(true);
    });
  }, [db, editingId]);

  const save = async () => {
    if (!person.trim()) return notify('Who is it with?', 'Add the person’s name.');
    if (principal <= 0) return notify('Add the amount');
    const id = await saveLoan(db, { id: editingId, person: person.trim(), direction, principal, account_id: accountId, date, due_date: dueDate, note: note.trim() });
    await syncLoanReminder(db, id, remind, fmt);
    bumpData();
    goBack();
  };

  if (!loaded) return <Screen back title="Loan"><Txt>Loading…</Txt></Screen>;
  if (missing) return <Screen back title="Loan"><Txt>This loan no longer exists.</Txt></Screen>;

  return (
    <Screen back title={editingId ? 'Edit loan' : 'New loan'} padBottom={60}>
      <Segmented
        value={direction}
        onChange={setDirection}
        options={[
          { key: 'borrowed', label: 'I borrowed', color: c.expense },
          { key: 'lent', label: 'I lent', color: c.income },
        ]}
      />
      <Field label={direction === 'borrowed' ? 'Borrowed from' : 'Lent to'}>
        <Input value={person} onChangeText={setPerson} placeholder="Name" autoFocus={!editingId} />
      </Field>
      <Field label="Amount">
        <AmountInput value={principal} onChange={setPrincipal} />
      </Field>
      <Field
        label={direction === 'borrowed' ? 'Money went into (optional)' : 'Money came out of (optional)'}
        hint="Pick an account to keep its balance right. Skip it if the loan never touched your accounts."
      >
        <ChipRow>
          <Chip label="None" selected={accountId === null} onPress={() => setAccountId(null)} />
          {accounts.map((a) => (
            <Chip key={a.id} emoji={a.emoji} label={a.name} selected={accountId === a.id} onPress={() => setAccountId(a.id)} />
          ))}
        </ChipRow>
      </Field>
      <Field label="Date">
        <DateField value={date} onChange={(d) => d && setDate(d)} />
      </Field>
      <Field label="Due date (optional)" hint="You’ll get a reminder at 9am that day.">
        <DateField value={dueDate} onChange={setDueDate} optional placeholder="No due date" />
      </Field>
      <Field label="Note">
        <Input value={note} onChangeText={setNote} placeholder="What was it for?" multiline />
      </Field>
      <Button label="Save" icon="checkmark" onPress={save} style={{ marginTop: 8 }} />
    </Screen>
  );
}
