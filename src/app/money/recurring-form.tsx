import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { goBack } from '@/lib/nav';
import { useTheme } from '@/theme/ThemeProvider';
import { AmountInput, Button, Chip, ChipRow, Field, Input, Row, Screen, Segmented, ToggleRow, Txt } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { deleteRecurring, getRecurring, listAccounts, listCategories, saveRecurring } from '@/db/money';
import { cancelReminder } from '@/lib/notifications';
import { syncRecurringReminder } from '@/lib/reminders';
import { bumpData, useApp, useMoneyFormat } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

export default function RecurringForm() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const fmt = useMoneyFormat();
  const remindersOn = useApp((s) => s.settings.moneyReminders);
  const params = useLocalSearchParams<{ id?: string; salary?: string }>();
  const editingId = params.id ? Number(params.id) : undefined;
  const [loaded, setLoaded] = useState(!editingId);
  const [missing, setMissing] = useState(false);
  const [isSalary, setIsSalary] = useState(params.salary === '1' || !editingId);
  const [kind, setKind] = useState<'income' | 'expense'>('income');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState(0);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [day, setDay] = useState(1);
  const [active, setActive] = useState(true);
  const [remind, setRemind] = useState(true);
  const [notificationId, setNotificationId] = useState<string | null>(null);

  const lists = useData(async (d) => {
    const [accounts, categories] = await Promise.all([listAccounts(d), listCategories(d)]);
    return { accounts, categories };
  }).data;

  useEffect(() => {
    if (!editingId) return;
    getRecurring(db, editingId).then((r) => {
      if (r) {
        setIsSalary(!!r.is_salary);
        setKind(r.kind);
        setTitle(r.title);
        setAmount(r.amount);
        setAccountId(r.account_id);
        setCategoryId(r.category_id);
        setDay(r.day_of_month);
        setActive(!!r.active);
        setRemind(!!r.remind);
        setNotificationId(r.notification_id);
      }
      setMissing(!r);
      setLoaded(true);
    });
  }, [db, editingId]);

  // A salary is always income, in the Salary category unless another one is picked.
  const effectiveKind = isSalary ? 'income' : kind;
  const salaryCategoryId = lists?.categories.find((x) => x.name === 'Salary' && x.kind === 'income')?.id ?? null;
  const effectiveCategoryId = categoryId ?? (isSalary ? salaryCategoryId : null);

  const save = async () => {
    if (!title.trim()) return notify('Give it a name', isSalary ? 'e.g. Office salary, ABC Pvt Ltd' : 'e.g. Rent, Internet, Electricity');
    if (amount <= 0) return notify('Add the monthly amount');
    const id = await saveRecurring(db, {
      id: editingId,
      title: title.trim(),
      kind: effectiveKind,
      is_salary: isSalary ? 1 : 0,
      amount,
      account_id: accountId,
      category_id: effectiveCategoryId,
      day_of_month: day,
      active: active ? 1 : 0,
      remind: remind ? 1 : 0,
    });
    await syncRecurringReminder(db, id, remindersOn, fmt);
    bumpData();
    goBack();
  };

  const remove = async () => {
    if (!editingId) return;
    if (await confirm('Delete this?', 'Past transactions you recorded from it are kept.')) {
      await cancelReminder(notificationId);
      await deleteRecurring(db, editingId);
      bumpData();
      goBack();
    }
  };

  if (!loaded) return <Screen back title="Monthly item"><Txt>Loading…</Txt></Screen>;
  if (missing) return <Screen back title="Monthly item"><Txt>This item no longer exists.</Txt></Screen>;
  const cats = (lists?.categories ?? []).filter((x) => x.kind === effectiveKind);

  return (
    <Screen back title={editingId ? 'Edit' : isSalary ? 'Add salary' : 'Add monthly item'} padBottom={60}>
      <Segmented
        value={isSalary ? 'salary' : kind}
        onChange={(k) => {
          if (k === 'salary') {
            setIsSalary(true);
            setCategoryId(null);
          } else {
            setIsSalary(false);
            setKind(k);
            setCategoryId(null);
          }
        }}
        options={[
          { key: 'salary', label: '💰 Salary' },
          { key: 'expense', label: 'Bill', color: c.expense },
          { key: 'income', label: 'Other income', color: c.income },
        ]}
      />
      <Field label="Name">
        <Input
          value={title}
          onChangeText={setTitle}
          placeholder={isSalary ? 'e.g. Office salary, My company' : kind === 'expense' ? 'e.g. Rent, Internet, School fee' : 'e.g. Shop rent received'}
        />
      </Field>
      <Field label="Usual amount each month">
        <AmountInput value={amount} onChange={setAmount} />
      </Field>
      <Field label="Day of the month">
        <ChipRow>
          {DAYS.map((d) => (
            <Chip key={d} label={String(d)} selected={day === d} onPress={() => setDay(d)} />
          ))}
        </ChipRow>
      </Field>
      <Field label={effectiveKind === 'income' ? 'Usually arrives in' : 'Usually paid from'}>
        <ChipRow>
          {(lists?.accounts ?? []).map((a) => (
            <Chip key={a.id} emoji={a.emoji} label={a.name} selected={accountId === a.id} onPress={() => setAccountId(a.id)} />
          ))}
        </ChipRow>
      </Field>
      {!isSalary && (
        <Field label="Category">
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            {cats.map((cat) => (
              <Chip key={cat.id} emoji={cat.emoji} label={cat.name} selected={effectiveCategoryId === cat.id} onPress={() => setCategoryId(cat.id)} />
            ))}
          </Row>
        </Field>
      )}
      <ToggleRow label="Remind me" sub="A notification at 9am on that day (days after the 28th remind on the 28th)" value={remind} onChange={setRemind} />
      {editingId ? <ToggleRow label="Active" sub="Pause it without deleting" value={active} onChange={setActive} /> : null}
      <Button label="Save" icon="checkmark" onPress={save} style={{ marginTop: 8 }} />
      {editingId ? <Button label="Delete" variant="danger" icon="trash-outline" onPress={remove} /> : null}
    </Screen>
  );
}
