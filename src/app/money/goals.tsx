import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Card, EmptyState, FAB, ProgressBar, Row, Screen, Txt } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { listGoals } from '@/db/money';
import { goalProgress, monthlyNeeded } from '@/lib/finance';
import { formatMoney } from '@/lib/money';
import { formatMonth } from '@/lib/dates';
import { useMoneyFormat } from '@/lib/store';

export default function Goals() {
  const fmt = useMoneyFormat();
  const { data } = useData((db) => listGoals(db));

  return (
    <View style={{ flex: 1 }}>
      <Screen back title="Savings goals" subtitle="A home, a car, Umrah, a rainy-day fund…">
        {data && data.length === 0 && (
          <EmptyState emoji="🐷" title="Start a goal" line="Pick something you’re saving for and add to it whenever you can. Every bit counts." />
        )}
        {(data ?? []).map((g) => {
          const p = goalProgress(g.saved, g.target);
          const perMonth = monthlyNeeded(g.saved, g.target, g.deadline);
          return (
            <Card key={g.id} onPress={() => router.push({ pathname: '/money/goal/[id]', params: { id: String(g.id) } })} style={{ gap: 8 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row gap={10} style={{ flex: 1 }}>
                  <Text style={{ fontSize: 28 }}>{g.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Txt v="h3">{g.name}</Txt>
                    <Txt v="small">
                      {formatMoney(g.saved, fmt)} of {formatMoney(g.target, fmt)}
                    </Txt>
                  </View>
                </Row>
                <Txt v="h2" color={g.color}>
                  {Math.round(p.fill * 100)}%
                </Txt>
              </Row>
              <ProgressBar fill={p.fill} color={g.color} height={10} />
              <Txt v="small">
                {p.done
                  ? 'Reached! 🎉'
                  : g.deadline
                    ? `${formatMoney(perMonth ?? 0, fmt)}/month to reach it by ${formatMonth(g.deadline.slice(0, 7))}`
                    : `${formatMoney(p.left, fmt)} to go`}
              </Txt>
            </Card>
          );
        })}
      </Screen>
      <FAB label="Add goal" onPress={() => router.push('/money/goal-form')} />
    </View>
  );
}
