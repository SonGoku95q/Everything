import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { Amount, Button, Card, EmptyState, Pill, Row, SectionTitle, Screen, Txt } from '@/components/ui';
import { TaskRow } from '@/components/TaskRow';
import { useData } from '@/hooks/useData';
import { useApp } from '@/lib/store';
import { addDays, formatDate, greeting, monthKey, relativeDay, today } from '@/lib/dates';
import { dueState, recurringStatus } from '@/lib/finance';
import { quoteOfTheDay } from '@/data/quotes';
import { listLoans, listRecurring, monthTotals, totalBalance } from '@/db/money';
import { listDueTasks, taskStats } from '@/db/tasks';

export default function Home() {
  const { c } = useTheme();
  const name = useApp((s) => s.settings.name);
  const now = today();
  const { title, line } = greeting(name);
  const qod = quoteOfTheDay(now);

  const { data } = useData(async (db) => {
    const [balance, month, tasks, stats, recurring, loans] = await Promise.all([
      totalBalance(db),
      monthTotals(db, monthKey(now)),
      listDueTasks(db, addDays(now, 1)),
      taskStats(db, now),
      listRecurring(db),
      listLoans(db),
    ]);
    const moneyDue = recurring
      .filter((r) => r.active)
      .map((r) => ({ r, s: recurringStatus(r.day_of_month, r.last_done_month, now) }))
      .filter((x) => x.s.kind === 'due' || (x.s.kind === 'upcoming' && x.s.daysLeft <= 3));
    const loansDue = loans
      .filter((l) => !l.settled && l.due_date)
      .map((l) => ({ l, d: dueState(l.due_date, now) }))
      .filter((x) => x.d.kind === 'overdue' || x.d.kind === 'soon');
    return { balance, month, tasks, stats, moneyDue, loansDue };
  }, [now]);

  return (
    <Screen>
      <View style={{ marginTop: 8, marginBottom: 4 }}>
        <Txt v="small" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
          {formatDate(now)}
        </Txt>
        <Txt v="hero">{title}</Txt>
        <Txt v="body" color={c.textSoft}>
          {line}
        </Txt>
      </View>

      <Card tint={c.accentSoft} onPress={() => router.navigate('/lift')} style={{ gap: 8 }}>
        <Txt v="tiny" color={c.accent}>
          TODAY’S LINE FOR YOU
        </Txt>
        <Txt v="quote" style={{ fontSize: 19, lineHeight: 27 }}>
          “{qod.text}”
        </Txt>
        {qod.author ? <Txt v="small">— {qod.author}</Txt> : null}
      </Card>

      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        <QuickAction emoji="➖" label="Expense" onPress={() => router.push({ pathname: '/money/transaction-form', params: { kind: 'expense' } })} />
        <QuickAction emoji="➕" label="Income" onPress={() => router.push({ pathname: '/money/transaction-form', params: { kind: 'income' } })} />
        <QuickAction emoji="✅" label="Task" onPress={() => router.push('/tasks/task-form')} />
        <QuickAction emoji="🌼" label="Lift me" onPress={() => router.navigate('/lift')} />
      </Row>

      <Card onPress={() => router.navigate('/money')} style={{ gap: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <Txt v="tiny">ALL ACCOUNTS</Txt>
            <Amount value={data?.balance ?? 0} v="h1" />
          </View>
          <Text style={{ fontSize: 34 }}>👛</Text>
        </Row>
        <Row gap={12}>
          <MiniStat label="In this month" value={data?.month.income ?? 0} kind="income" />
          <MiniStat label="Spent this month" value={data?.month.expense ?? 0} kind="expense" />
        </Row>
      </Card>

      {data && (data.moneyDue.length > 0 || data.loansDue.length > 0) && (
        <>
          <SectionTitle title="Money coming up" action={{ label: 'Salary & bills', onPress: () => router.push('/money/recurring') }} />
          <Card style={{ gap: 4 }}>
            {data.moneyDue.map(({ r, s }) => (
              <Row key={`r${r.id}`} style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
                <View style={{ flex: 1 }}>
                  <Txt v="bodyStrong">
                    {r.is_salary ? '💰' : r.category_emoji ?? '🧾'} {r.title}
                  </Txt>
                  <Txt v="small" color={s.kind === 'due' ? c.warn : c.textSoft}>
                    {s.kind === 'due' ? (s.daysLate === 0 ? 'Due today' : `Due ${s.daysLate} day${s.daysLate > 1 ? 's' : ''} ago`) : `in ${s.kind === 'upcoming' ? s.daysLeft : 0} days`}
                  </Txt>
                </View>
                {s.kind === 'due' ? (
                  <Button small variant="soft" label={r.kind === 'income' ? 'Received?' : 'Paid?'} onPress={() => router.push('/money/recurring')} />
                ) : (
                  <Amount value={r.amount} kind={r.kind} />
                )}
              </Row>
            ))}
            {data.loansDue.map(({ l, d }) => (
              <Row key={`l${l.id}`} style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
                <View style={{ flex: 1 }}>
                  <Txt v="bodyStrong">
                    {l.direction === 'borrowed' ? '🤝 Repay' : '🫴 Collect from'} {l.person}
                  </Txt>
                  <Txt v="small" color={d.kind === 'overdue' ? c.expense : c.textSoft}>
                    {d.kind === 'overdue' ? `Overdue by ${d.days} day${d.days > 1 ? 's' : ''}` : relativeDay(l.due_date!)}
                  </Txt>
                </View>
                <Amount value={l.principal - l.paid} kind={l.direction === 'borrowed' ? 'expense' : 'income'} />
              </Row>
            ))}
          </Card>
        </>
      )}

      <SectionTitle title="Today’s tasks" action={{ label: 'All tasks', onPress: () => router.navigate('/tasks') }} />
      {data && data.tasks.length === 0 ? (
        <EmptyState
          emoji="🍃"
          title="Nothing due today"
          line={data.stats.doneToday > 0 ? `You finished ${data.stats.doneToday} today. Lovely work.` : 'Enjoy the calm, or plan something.'}
          action={{ label: 'Add a task', onPress: () => router.push('/tasks/task-form') }}
        />
      ) : (
        <Card style={{ paddingVertical: 8 }}>
          {data && (data.stats.overdue > 0 || data.stats.doneToday > 0) && (
            <Row gap={6} style={{ paddingTop: 6 }}>
              {data.stats.overdue > 0 && <Pill label={`${data.stats.overdue} OVERDUE`} color={c.expense} bg={c.expenseSoft} />}
              {data.stats.doneToday > 0 && <Pill label={`${data.stats.doneToday} DONE TODAY`} color={c.income} bg={c.incomeSoft} />}
            </Row>
          )}
          {data?.tasks.slice(0, 8).map((t) => <TaskRow key={t.id} task={t} />)}
        </Card>
      )}
    </Screen>
  );
}

function QuickAction({ emoji, label, onPress }: { emoji: string; label: string; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={{ flexGrow: 1, flexBasis: '22%', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6, gap: 4 }}>
      <Text style={{ fontSize: 22 }}>{emoji}</Text>
      <Txt v="small" numberOfLines={1}>
        {label}
      </Txt>
    </Card>
  );
}

function MiniStat({ label, value, kind }: { label: string; value: number; kind: 'income' | 'expense' }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: kind === 'income' ? c.incomeSoft : c.expenseSoft, borderRadius: 14, padding: 12 }}>
      <Txt v="small">{label}</Txt>
      <Amount value={value} kind={kind} />
    </View>
  );
}
