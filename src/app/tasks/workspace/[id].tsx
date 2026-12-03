import { useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, Card, EmptyState, FAB, IconButton, ProgressBar, Row, Screen, SectionTitle, Txt } from '@/components/ui';
import { TaskRow } from '@/components/TaskRow';
import { QuickAdd } from '@/components/QuickAdd';
import { useData } from '@/hooks/useData';
import { getWorkspace, listProjects, listTasks, saveTask } from '@/db/tasks';
import { bumpData } from '@/lib/store';

export default function WorkspaceScreen() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [showDone, setShowDone] = useState(false);

  const { data } = useData(
    async (d) => {
      const [ws, projects, loose] = await Promise.all([
        getWorkspace(d, id),
        listProjects(d, id),
        listTasks(d, { workspaceId: id, projectId: 'none', includeDone: showDone }),
      ]);
      return { ws, projects, loose };
    },
    [id, showDone]
  );

  const ws = data?.ws;
  if (!ws) return <Screen back title="Space">{data ? <Txt>This space no longer exists.</Txt> : null}</Screen>;

  const active = data.projects.filter((p) => !p.archived);
  const archived = data.projects.filter((p) => p.archived);

  const add = async (title: string) => {
    await saveTask(db, { workspace_id: id, project_id: null, title, notes: '', priority: 1, status: 'todo', due_date: null, due_time: null });
    bumpData();
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen
        back
        title={`${ws.emoji} ${ws.name}`}
        right={<IconButton icon="create-outline" label="Edit space" onPress={() => router.push({ pathname: '/tasks/workspace-form', params: { id: String(id) } })} />}
      >
        <SectionTitle
          title="Projects"
          action={{ label: '+ New project', onPress: () => router.push({ pathname: '/tasks/project-form', params: { workspaceId: String(id) } }) }}
        />
        {active.length === 0 ? (
          <EmptyState
            emoji="🗂️"
            title="No projects yet"
            line={`Group work in ${ws.name} into projects, e.g. a client, a product launch or a side hustle.`}
            action={{ label: 'Create a project', onPress: () => router.push({ pathname: '/tasks/project-form', params: { workspaceId: String(id) } }) }}
          />
        ) : (
          active.map((p) => {
            const total = p.open_count + p.done_count;
            return (
              <Card key={p.id} onPress={() => router.push({ pathname: '/tasks/project/[id]', params: { id: String(p.id) } })} style={{ gap: 8 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Row gap={10} style={{ flex: 1 }}>
                    <Text style={{ fontSize: 24 }}>{p.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Txt v="h3" numberOfLines={1}>
                        {p.name}
                      </Txt>
                      <Txt v="small">
                        {p.open_count} open · {p.done_count} done
                      </Txt>
                    </View>
                  </Row>
                  <Txt v="bodyStrong" color={ws.color}>
                    {total ? Math.round((p.done_count / total) * 100) : 0}%
                  </Txt>
                </Row>
                <ProgressBar fill={total ? p.done_count / total : 0} color={ws.color} />
              </Card>
            );
          })
        )}

        <SectionTitle title="Loose tasks" action={{ label: showDone ? 'Hide done' : 'Show done', onPress: () => setShowDone(!showDone) }} />
        <QuickAdd placeholder={`Add to ${ws.name}…`} onAdd={add} />
        {data.loose.length > 0 ? (
          <Card style={{ paddingVertical: 6 }}>
            {data.loose.map((t) => (
              <TaskRow key={t.id} task={t} showWorkspace={false} />
            ))}
          </Card>
        ) : (
          <Txt v="small" center color={c.muted}>
            Tasks that don’t belong to a project live here.
          </Txt>
        )}

        {archived.length > 0 && (
          <>
            <SectionTitle title="Archived projects" />
            {archived.map((p) => (
              <Button
                key={p.id}
                variant="ghost"
                small
                label={`${p.emoji} ${p.name}`}
                onPress={() => router.push({ pathname: '/tasks/project/[id]', params: { id: String(p.id) } })}
              />
            ))}
          </>
        )}
      </Screen>
      <FAB label="New task" onPress={() => router.push({ pathname: '/tasks/task-form', params: { workspaceId: String(id) } })} />
    </View>
  );
}
