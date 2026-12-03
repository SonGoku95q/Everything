import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { Amount, Card, EmptyState, FAB, ProgressBar, Row, Screen, Segmented, Txt } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { listLoans, type Loan } from '@/db/money';
import { formatDate, relativeDay } from '@/lib/dates';
import { dueState, loanProgress } from '@/lib/finance';
import { formatMoney } from '@/lib/money';
import { useMoneyFormat } from '@/lib/store';

type Tab = 'borrowed' | 'lent' | 'settled';

export default function Loans() {
  const { c } = useTheme();
  const [tab, setTab] = useState<Tab>('borrowed');
  const { data } = useData((db) => listLoans(db));
  const loans = data ?? [];
  const open = loans.filter((l) => !l.settled);
  const iOwe = open.filter((l) => l.direction === 'borrowed').reduce((s, l) => s + l.principal - l.paid, 0);
  const owed = open.filter((l) => l.direction === 'lent').reduce((s, l) => s + l.principal - l.paid, 0);
  const shown = tab === 'settled' ? loans.filter((l) => l.settled) : open.filter((l) => l.direction === tab);

  return (
    <View style={{ flex: 1 }}>
      <Screen back title="Borrow & lend" subtitle="Who you owe, and who owes you">
        <Row gap={12}>
          <Card style={{ flex: 1, padding: 14 }} tint={c.expenseSoft}>
            <Txt v="small">I owe</Txt>
            <Amount value={iOwe} kind="expense" v="h2" />
          </Card>
          <Card style={{ flex: 1, padding: 14 }} tint={c.incomeSoft}>
            <Txt v="small">Owed to me</Txt>
            <Amount value={owed} kind="income" v="h2" />
          </Card>
        </Row>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { key: 'borrowed', label: 'I borrowed' },
            { key: 'lent', label: 'I lent' },
            { key: 'settled', label: 'Settled' },
          ]}
        />
        {data && shown.length === 0 && (
          <EmptyState
            emoji={tab === 'settled' ? '🕊️' : '🤝'}
            title={tab === 'settled' ? 'Nothing settled yet' : tab === 'borrowed' ? 'You owe no one. Lovely.' : 'No one owes you'}
            line={tab === 'settled' ? undefined : 'Tap + to record money borrowed or lent.'}
          />
        )}
        {shown.map((l) => (
          <LoanCard key={l.id} loan={l} />
        ))}
      </Screen>
      <FAB label="Add loan" onPress={() => router.push({ pathname: '/money/loan-form', params: { direction: tab === 'lent' ? 'lent' : 'borrowed' } })} />
    </View>
  );
}

function LoanCard({ loan: l }: { loan: Loan }) {
  const { c } = useTheme();
  const fmt = useMoneyFormat();
  const remaining = Math.max(0, l.principal - l.paid);
  const due = dueState(l.settled ? null : l.due_date);
  return (
    <Card onPress={() => router.push({ pathname: '/money/loan/[id]', params: { id: String(l.id) } })} style={{ gap: 8 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Txt v="h3">
            {l.direction === 'borrowed' ? '🤝' : '🫴'} {l.person}
          </Txt>
          <Txt v="small">
            {l.direction === 'borrowed' ? 'Borrowed' : 'Lent'} {formatMoney(l.principal, fmt)} · {formatDate(l.date)}
          </Txt>
        </View>
        {l.settled ? (
          <Txt v="small" color={c.income} style={{ fontFamily: 'Nunito_700Bold' }}>
            Settled ✓
          </Txt>
        ) : (
          <Amount value={remaining} kind={l.direction === 'borrowed' ? 'expense' : 'income'} />
        )}
      </Row>
      <ProgressBar fill={loanProgress(l.principal, remaining)} color={c.income} />
      {due.kind !== 'none' && (
        <Txt v="small" color={due.kind === 'overdue' ? c.expense : due.kind === 'soon' ? c.warn : c.textSoft}>
          {due.kind === 'overdue' ? `Overdue by ${due.days} day${due.days > 1 ? 's' : ''}` : `Due ${relativeDay(l.due_date!)}`}
        </Txt>
      )}
    </Card>
  );
}
