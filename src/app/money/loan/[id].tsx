import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { goBack } from '@/lib/nav';
import { useTheme } from '@/theme/ThemeProvider';
import {
  Amount, AmountInput, Button, Card, Chip, ChipRow, DateField, Field, IconButton, Input, ListRow, Ring, Row, Screen, SectionTitle, Txt,
} from '@/components/ui';
import { useData } from '@/hooks/useData';
import { addLoanPayment, deleteLoan, deleteLoanPayment, getLoan, listAccounts, listLoanPayments } from '@/db/money';
import { formatDate, relativeDay, today } from '@/lib/dates';
import { loanProgress } from '@/lib/finance';
import { formatMoney } from '@/lib/money';
import { cancelReminder } from '@/lib/notifications';
import { syncLoanReminder } from '@/lib/reminders';
import { bumpData, useApp, useMoneyFormat } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';

export default function LoanDetail() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const fmt = useMoneyFormat();
  const remind = useApp((s) => s.settings.moneyReminders);
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [payOpen, setPayOpen] = useState(false);
  const [amount, setAmount] = useState(0);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const [formKey, setFormKey] = useState(0);

  const { data } = useData(
    async (d) => {
      const [loan, payments, accounts] = await Promise.all([getLoan(d, id), listLoanPayments(d, id), listAccounts(d)]);
      return { loan, payments, accounts };
    },
    [id]
  );
  const loan = data?.loan;
  if (!loan) return <Screen back title="Loan">{data ? <Txt>This loan no longer exists.</Txt> : null}</Screen>;

  const remaining = Math.max(0, loan.principal - loan.paid);
  const borrowed = loan.direction === 'borrowed';

  const openPay = (full = false) => {
    setAmount(full ? remaining : 0);
    setAccountId(loan.account_id);
    setDate(today());
    setNote('');
    setFormKey((k) => k + 1);
    setPayOpen(true);
  };

  const savePayment = async () => {
    if (amount <= 0) return notify('Add the amount');
    if (amount > remaining && !(await confirm('More than what’s left?', `Only ${formatMoney(remaining, fmt)} is remaining. Record anyway?`, 'Record'))) return;
    await addLoanPayment(db, { loan_id: id, amount, account_id: accountId, date, note: note.trim() });
    await syncLoanReminder(db, id, remind, fmt);
    bumpData();
    setPayOpen(false);
  };

  const removePayment = async (pid: number) => {
    if (await confirm('Remove this payment?', 'The remaining amount will go back up.')) {
      await deleteLoanPayment(db, pid, id);
      await syncLoanReminder(db, id, remind, fmt);
      bumpData();
    }
  };

  const removeLoan = async () => {
    if (await confirm(`Delete loan with ${loan.person}?`, 'This also deletes its payment history.')) {
      await cancelReminder(loan.notification_id);
      await deleteLoan(db, id);
      bumpData();
      goBack();
    }
  };

  return (
    <Screen
      back
      title={loan.person}
      subtitle={`${borrowed ? 'You borrowed' : 'You lent'} on ${formatDate(loan.date)}`}
      right={<IconButton icon="create-outline" label="Edit loan" onPress={() => router.push({ pathname: '/money/loan-form', params: { id: String(id) } })} />}
    >
      <Card style={{ alignItems: 'center', gap: 10 }}>
        <Ring fill={loanProgress(loan.principal, remaining)} size={120} stroke={12} color={c.income}>
          <Txt v="h2">{Math.round(loanProgress(loan.principal, remaining) * 100)}%</Txt>
          <Txt v="tiny">{borrowed ? 'REPAID' : 'RECEIVED'}</Txt>
        </Ring>
        <Txt v="small">{loan.settled ? 'All settled 🕊️' : borrowed ? 'You still owe' : 'They still owe you'}</Txt>
        {!loan.settled && <Amount value={remaining} v="hero" kind={borrowed ? 'expense' : 'income'} />}
        <Txt v="small">
          of {formatMoney(loan.principal, fmt)}
          {loan.due_date && !loan.settled ? ` · due ${relativeDay(loan.due_date)}` : ''}
          {loan.account_name ? ` · via ${loan.account_name}` : ''}
        </Txt>
        {loan.note ? <Txt v="body" center color={c.textSoft}>“{loan.note}”</Txt> : null}
      </Card>

      {!loan.settled && !payOpen && (
        <Row gap={8}>
          <Button label={borrowed ? 'Record repayment' : 'Record payment'} icon="add" onPress={() => openPay()} style={{ flex: 1 }} />
          <Button label="Settle all" variant="soft" onPress={() => openPay(true)} />
        </Row>
      )}

      {payOpen && (
        <Card style={{ gap: 12 }} key={formKey}>
          <Txt v="h3">{borrowed ? `Paying back ${loan.person}` : `${loan.person} paid you`}</Txt>
          <AmountInput value={amount} onChange={setAmount} autoFocus />
          <Field label={borrowed ? 'Paid from' : 'Received into'}>
            <ChipRow>
              <Chip label="None" selected={accountId === null} onPress={() => setAccountId(null)} />
              {(data?.accounts ?? []).map((a) => (
                <Chip key={a.id} emoji={a.emoji} label={a.name} selected={accountId === a.id} onPress={() => setAccountId(a.id)} />
              ))}
            </ChipRow>
          </Field>
          <Field label="Date">
            <DateField value={date} onChange={(d) => d && setDate(d)} />
          </Field>
          <Input value={note} onChangeText={setNote} placeholder="Note (optional)" />
          <Row gap={8}>
            <Button label="Cancel" variant="ghost" onPress={() => setPayOpen(false)} style={{ flex: 1 }} />
            <Button label="Save" icon="checkmark" onPress={savePayment} style={{ flex: 1 }} />
          </Row>
        </Card>
      )}

      <SectionTitle title="History" />
      <Card style={{ paddingVertical: 4 }}>
        <ListRow
          emoji={borrowed ? '🤝' : '🫴'}
          title={borrowed ? 'Borrowed' : 'Lent'}
          subtitle={formatDate(loan.date)}
          right={<Amount value={loan.principal} />}
        />
        {data?.payments.map((p) => (
          <ListRow
            key={p.id}
            emoji="💸"
            emojiBg={c.incomeSoft}
            title={borrowed ? 'Repaid' : 'Received'}
            subtitle={[formatDate(p.date), p.account_name, p.note].filter(Boolean).join(' · ')}
            right={
              <Row gap={6}>
                <Amount value={p.amount} kind="income" />
                <IconButton icon="close" label="Remove payment" onPress={() => removePayment(p.id)} />
              </Row>
            }
          />
        ))}
      </Card>
      <Button label="Delete loan" variant="danger" icon="trash-outline" onPress={removeLoan} />
    </Screen>
  );
}
