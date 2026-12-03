import { View } from 'react-native';
import { router } from 'expo-router';
import { Amount, Card, FAB, ListRow, Screen, SectionTitle, Txt } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { listAccounts } from '@/db/money';
import { ACCOUNT_TYPES } from '@/data/defaults';
import { useTheme } from '@/theme/ThemeProvider';

export default function Accounts() {
  const { c } = useTheme();
  const { data } = useData((db) => listAccounts(db, true));
  const active = (data ?? []).filter((a) => !a.archived);
  const archived = (data ?? []).filter((a) => a.archived);
  const total = active.reduce((s, a) => s + a.balance, 0);

  return (
    <View style={{ flex: 1 }}>
      <Screen back title="Accounts" subtitle="Cash, banks and wallets">
        <Card tint={c.accentSoft}>
          <Txt v="small">Total across accounts</Txt>
          <Amount value={total} v="hero" />
        </Card>
        <Card style={{ paddingVertical: 4 }}>
          {active.map((a) => (
            <ListRow
              key={a.id}
              emoji={a.emoji}
              title={a.name}
              subtitle={ACCOUNT_TYPES.find((t) => t.key === a.type)?.label ?? a.type}
              right={<Amount value={a.balance} kind={a.balance < 0 ? 'expense' : 'neutral'} />}
              onPress={() => router.push({ pathname: '/money/transactions', params: { accountId: String(a.id) } })}
              onLongPress={() => router.push({ pathname: '/money/account-form', params: { id: String(a.id) } })}
            />
          ))}
        </Card>
        <Txt v="small" center>
          Tap an account to see its history. Long-press to edit it.
        </Txt>
        {archived.length > 0 && (
          <>
            <SectionTitle title="Archived" />
            <Card style={{ paddingVertical: 4, opacity: 0.7 }}>
              {archived.map((a) => (
                <ListRow
                  key={a.id}
                  emoji={a.emoji}
                  title={a.name}
                  right={<Amount value={a.balance} />}
                  onPress={() => router.push({ pathname: '/money/account-form', params: { id: String(a.id) } })}
                />
              ))}
            </Card>
          </>
        )}
        <SectionTitle title="Move money" />
        <Card onPress={() => router.push({ pathname: '/money/transaction-form', params: { kind: 'transfer' } })}>
          <Txt v="bodyStrong">🔁 Transfer between accounts</Txt>
          <Txt v="small">e.g. withdraw cash from the bank, or top up your wallet.</Txt>
        </Card>
      </Screen>
      <FAB label="Add account" onPress={() => router.push('/money/account-form')} />
    </View>
  );
}
