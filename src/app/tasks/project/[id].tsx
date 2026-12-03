import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useTheme } from '@/theme/ThemeProvider';
import { Card, EmptyState, FAB, IconButton, ProgressBar, Row, Screen, SectionTitle, Txt } from '@/components/ui';
import { TaskRow } from '@/components/TaskRow';
import { QuickAdd } from '@/components/QuickAdd';
import { useData } from '@/hooks/useData';
import { getProject, getWorkspace, listTasks, saveTask } from '@/db/tasks';
import { bumpData } from '@/lib/store';

export default function ProjectScreen() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [showDone, setShowDone] = useState(false);

  const { data } = useData(
    async (d) => {
      const project = await getProject(d, id);
      if (!project) return { project: null, ws: null, tasks: [] };
      const [ws, tasks] = await Promise.all([getWorkspace(d, project.workspace_id), listTasks(d, { projectId: id, includeDone: true })]);
      return { project, ws, tasks };
    },
    [id]
  );

  const project = data?.project;
  if (!project || !data?.ws) return <Screen back title="Project">{data ? <Txt>This project no longer exists.</Txt> : null}</Screen>;

  const doing = data.tasks.filter((t) => t.status === 'doing');
  const todo = data.tasks.filter((t) => t.status === 'todo');
  const done = data.tasks.filter((t) => t.status === 'done');
  const total = data.tasks.length;

  const add = async (title: string) => {
    await saveTask(db, { workspace_id: project.workspace_id, project_id: id, title, notes: '', priority: 1, status: 'todo', due_date: null, due_time: null });
    bumpData();
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen
        back
        title={`${project.emoji} ${project.name}`}
        subtitle={`${data.ws.emoji} ${data.ws.name}`}
        right={<IconButton icon="create-outline" label="Edit project" onPress={() => router.push({ pathname: '/tasks/project-form', params: { id: String(id) } })} />}
      >
        {project.note ? (
          <Card tint={c.cardAlt}>
            <Txt v="body">{project.note}</Txt>
          </Card>
        ) : null}
        {total > 0 && (
          <Card style={{ gap: 8 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt v="h3">Progress</Txt>
              <Txt v="bodyStrong">
                {done.length} of {total} done
              </Txt>
            </Row>
            <ProgressBar fill={done.length / total} color={data.ws.color} height={10} />
          </Card>
        )}
        <QuickAdd placeholder="Add a task to this project…" onAdd={add} />

        {total === 0 && <EmptyState emoji="📝" title="Empty project" line="Break it into small steps. Add the first one above." />}

        {doing.length > 0 && (
          <>
            <SectionTitle title="In progress" />
            <Card style={{ paddingVertical: 6 }}>
              {doing.map((t) => (
                <TaskRow key={t.id} task={t} showWorkspace={false} />
              ))}
            </Card>
          </>
        )}
        {todo.length > 0 && (
          <>
            <SectionTitle title="To do" />
            <Card style={{ paddingVertical: 6 }}>
              {todo.map((t) => (
                <TaskRow key={t.id} task={t} showWorkspace={false} />
              ))}
            </Card>
          </>
        )}
        {done.length > 0 && (
          <>
            <SectionTitle title={`Done (${done.length})`} action={{ label: showDone ? 'Hide' : 'Show', onPress: () => setShowDone(!showDone) }} />
            {showDone && (
              <Card style={{ paddingVertical: 6 }}>
                {done.map((t) => (
                  <TaskRow key={t.id} task={t} showWorkspace={false} />
                ))}
              </Card>
            )}
          </>
        )}
      </Screen>
      <FAB
        label="New task"
        onPress={() => router.push({ pathname: '/tasks/task-form', params: { workspaceId: String(project.workspace_id), projectId: String(id) } })}
      />
    </View>
  );
}
