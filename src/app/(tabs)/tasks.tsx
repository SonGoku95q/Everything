import { useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useTheme } from '@/theme/ThemeProvider';
import { Card, Chip, ChipRow, EmptyState, FAB, ProgressBar, Row, Screen, SectionTitle, Txt } from '@/components/ui';
import { TaskRow } from '@/components/TaskRow';
import { QuickAdd } from '@/components/QuickAdd';
import { useData } from '@/hooks/useData';
import { listDoingAndUndated, listDueTasks, listRecentlyDone, listWorkspaces, saveTask, taskStats } from '@/db/tasks';
import { addDays, today } from '@/lib/dates';
import { bumpData } from '@/lib/store';

export default function Tasks() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const { width } = useWindowDimensions();
  const now = today();
  const [quickWs, setQuickWs] = useState<number | null>(null);
  const [quickToday, setQuickToday] = useState(true);

  const { data } = useData(async (d) => {
    const [workspaces, due, undated, done, stats] = await Promise.all([
      listWorkspaces(d),
      listDueTasks(d, addDays(now, 7)),
      listDoingAndUndated(d),
      listRecentlyDone(d, 5),
      taskStats(d, now),
    ]);
    return {
      workspaces,
      focus: due.filter((t) => t.due_date! <= now),
      soon: due.filter((t) => t.due_date! > now),
      doing: undated.filter((t) => t.status === 'doing'),
      done,
      stats,
    };
  }, [now]);

  const wsId = quickWs ?? data?.workspaces[0]?.id ?? null;

  const quickAdd = async (title: string) => {
    if (!wsId) return;
    await saveTask(db, { workspace_id: wsId, project_id: null, title, notes: '', priority: 1, status: 'todo', due_date: quickToday ? now : null, due_time: null });
    bumpData();
  };

  const totalToday = (data?.stats.dueToday ?? 0) + (data?.stats.doneToday ?? 0);

  return (
    <View style={{ flex: 1 }}>
      <Screen title="Tasks" subtitle="Office, companies and your own projects">
        <QuickAdd placeholder="Add a task…" onAdd={quickAdd} />
        <ChipRow>
          <Chip label="Due today" emoji="📅" selected={quickToday} onPress={() => setQuickToday(!quickToday)} />
          {(data?.workspaces ?? []).map((w) => (
            <Chip key={w.id} emoji={w.emoji} label={w.name} selected={wsId === w.id} color={w.color} onPress={() => setQuickWs(w.id)} />
          ))}
        </ChipRow>

        {totalToday > 0 && (
          <Card tint={c.accentSoft} style={{ gap: 8 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt v="h3">Today’s progress</Txt>
              <Txt v="bodyStrong">
                {data?.stats.doneToday} / {totalToday}
              </Txt>
            </Row>
            <ProgressBar fill={(data?.stats.doneToday ?? 0) / totalToday} color={c.income} />
          </Card>
        )}

        <SectionTitle title="Focus" />
        {data && data.focus.length === 0 && data.doing.length === 0 ? (
          <EmptyState emoji="☕" title="Nothing due today" line="Pick something from your projects, or rest easy." />
        ) : (
          <Card style={{ paddingVertical: 6 }}>
            {data?.focus.map((t) => <TaskRow key={t.id} task={t} />)}
            {data?.doing.map((t) => <TaskRow key={t.id} task={t} />)}
          </Card>
        )}

        {data && data.soon.length > 0 && (
          <>
            <SectionTitle title="This week" />
            <Card style={{ paddingVertical: 6 }}>
              {data.soon.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </Card>
          </>
        )}

        <SectionTitle title="Spaces" action={{ label: '+ New space', onPress: () => router.push('/tasks/workspace-form') }} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {(data?.workspaces ?? []).map((w) => {
            const total = w.open_count + w.done_count;
            return (
              <Card
                key={w.id}
                onPress={() => router.push({ pathname: '/tasks/workspace/[id]', params: { id: String(w.id) } })}
                style={{ width: (width - 32 - 10) / 2, gap: 6, padding: 14, borderTopWidth: 4, borderTopColor: w.color }}
              >
                <Text style={{ fontSize: 26 }}>{w.emoji}</Text>
                <Txt v="h3" numberOfLines={1}>
                  {w.name}
                </Txt>
                <Txt v="small">
                  {w.open_count} open · {w.project_count} project{w.project_count === 1 ? '' : 's'}
                </Txt>
                <ProgressBar fill={total ? w.done_count / total : 0} color={w.color} height={6} />
              </Card>
            );
          })}
        </View>

        {data && data.done.length > 0 && (
          <>
            <SectionTitle title="Recently done" />
            <Card style={{ paddingVertical: 6 }}>
              {data.done.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </Card>
          </>
        )}
      </Screen>
      <FAB label="New task" onPress={() => router.push('/tasks/task-form')} />
    </View>
  );
}
