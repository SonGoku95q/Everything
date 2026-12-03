import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Amount, Card, EmptyState, FAB, IconButton, Input, Row, Screen, Txt } from '@/components/ui';
import { TxRow } from '@/components/TxRow';
import { useData } from '@/hooks/useData';
import { listTransactions, getAccount, type Transaction } from '@/db/money';
import { addMonths, formatDate, formatMonth, monthKey, today } from '@/lib/dates';
import { useTheme } from '@/theme/ThemeProvider';

export default function Transactions() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ month?: string; accountId?: string }>();
  const accountId = params.accountId ? Number(params.accountId) : undefined;
  const [month, setMonth] = useState(params.month ?? monthKey(today()));
  const [search, setSearch] = useState('');

  const { data } = useData(
    async (db) => {
      const [txs, account] = await Promise.all([
        listTransactions(db, { month: search.trim() ? undefined : month, accountId, search }),
        accountId ? getAccount(db, accountId) : Promise.resolve(null),
      ]);
      return { txs, account };
    },
    [month, search, accountId]
  );

  const groups = groupByDate(data?.txs ?? []);
  const income = (data?.txs ?? []).filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = (data?.txs ?? []).filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);

  return (
    <View style={{ flex: 1 }}>
      <Screen
        back
        title={data?.account ? `${data.account.emoji} ${data.account.name}` : 'Transactions'}
        subtitle={search.trim() ? 'Searching all months' : formatMonth(month)}
        right={
          !search.trim() && (
            <Row gap={6}>
              <IconButton icon="chevron-back" label="Previous month" onPress={() => setMonth(addMonths(month, -1))} />
              <IconButton icon="chevron-forward" label="Next month" onPress={() => setMonth(addMonths(month, 1))} />
            </Row>
          )
        }
      >
        <Input value={search} onChangeText={setSearch} placeholder="Search notes, categories, accounts…" />
        <Row gap={12}>
          <Card style={{ flex: 1, padding: 12 }} tint={c.incomeSoft}>
            <Txt v="small">In</Txt>
            <Amount value={income} kind="income" />
          </Card>
          <Card style={{ flex: 1, padding: 12 }} tint={c.expenseSoft}>
            <Txt v="small">Out</Txt>
            <Amount value={expense} kind="expense" />
          </Card>
        </Row>
        {data && groups.length === 0 && <EmptyState emoji="🍂" title="Nothing here" line={search ? 'No matches for that search.' : 'No transactions this month.'} />}
        {groups.map(([date, txs]) => (
          <View key={date} style={{ gap: 6 }}>
            <Txt v="tiny" style={{ marginLeft: 4 }}>
              {formatDate(date).toUpperCase()}
            </Txt>
            <Card style={{ paddingVertical: 4 }}>
              {txs.map((t) => (
                <TxRow key={t.id} tx={t} showDate={false} />
              ))}
            </Card>
          </View>
        ))}
      </Screen>
      <FAB
        label="Add transaction"
        onPress={() => router.push({ pathname: '/money/transaction-form', params: accountId ? { kind: 'expense', accountId: String(accountId) } : { kind: 'expense' } })}
      />
    </View>
  );
}

function groupByDate(txs: Transaction[]): [string, Transaction[]][] {
  const map = new Map<string, Transaction[]>();
  for (const t of txs) {
    const list = map.get(t.date) ?? [];
    list.push(t);
    map.set(t.date, list);
  }
  return [...map.entries()];
}
