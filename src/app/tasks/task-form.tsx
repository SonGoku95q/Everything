import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { goBack } from '@/lib/nav';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/typography';
import { Button, Chip, ChipRow, DateField, Field, Input, Row, Screen, Segmented, TimeField, Txt } from '@/components/ui';
import { PRIORITIES } from '@/components/TaskRow';
import { useData } from '@/hooks/useData';
import { deleteTask, getTask, listProjects, listSubtasks, listWorkspaces, replaceSubtasks, saveTask, type TaskStatus } from '@/db/tasks';
import { addDays, today } from '@/lib/dates';
import { cancelReminder } from '@/lib/notifications';
import { syncTaskReminder } from '@/lib/reminders';
import { bumpData, useApp } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';

type Item = { key: number; title: string; done: number };
let nextKey = 1;

export default function TaskForm() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const remindersOn = useApp((s) => s.settings.taskReminders);
  const params = useLocalSearchParams<{ id?: string; workspaceId?: string; projectId?: string }>();
  const editingId = params.id ? Number(params.id) : undefined;

  const [loaded, setLoaded] = useState(!editingId);
  const [missing, setMissing] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [workspaceId, setWorkspaceId] = useState<number | null>(params.workspaceId ? Number(params.workspaceId) : null);
  const [projectId, setProjectId] = useState<number | null>(params.projectId ? Number(params.projectId) : null);
  const [priority, setPriority] = useState(1);
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [dueTime, setDueTime] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [newItem, setNewItem] = useState('');
  const [notificationId, setNotificationId] = useState<string | null>(null);

  const workspaces = useData((d) => listWorkspaces(d)).data ?? [];
  const wsId = workspaceId ?? workspaces[0]?.id ?? null;
  const projects = useData((d) => (wsId ? listProjects(d, wsId) : Promise.resolve([])), [wsId]).data ?? [];

  useEffect(() => {
    if (!editingId) return;
    (async () => {
      const [t, subs] = await Promise.all([getTask(db, editingId), listSubtasks(db, editingId)]);
      if (t) {
        setTitle(t.title);
        setNotes(t.notes);
        setWorkspaceId(t.workspace_id);
        setProjectId(t.project_id);
        setPriority(t.priority);
        setStatus(t.status);
        setDueDate(t.due_date);
        setDueTime(t.due_time);
        setNotificationId(t.notification_id);
        setItems(subs.map((s) => ({ key: nextKey++, title: s.title, done: s.done })));
      }
      setMissing(!t);
      setLoaded(true);
    })();
  }, [db, editingId]);

  const addItem = () => {
    const t = newItem.trim();
    if (!t) return;
    setItems((xs) => [...xs, { key: nextKey++, title: t, done: 0 }]);
    setNewItem('');
  };

  const save = async () => {
    if (!title.trim()) return notify('What needs doing?', 'Give the task a title.');
    if (!wsId) return notify('Create a space first');
    const pending = newItem.trim() ? [...items, { key: nextKey++, title: newItem.trim(), done: 0 }] : items;
    const id = await saveTask(db, {
      id: editingId,
      workspace_id: wsId,
      project_id: projects.some((p) => p.id === projectId) ? projectId : null,
      title: title.trim(),
      notes: notes.trim(),
      priority,
      status,
      due_date: dueDate,
      due_time: dueDate ? dueTime : null,
    });
    await replaceSubtasks(db, id, pending);
    await syncTaskReminder(db, id, remindersOn);
    bumpData();
    goBack();
  };

  const remove = async () => {
    if (!editingId) return;
    if (await confirm('Delete this task?', title)) {
      await cancelReminder(notificationId);
      await deleteTask(db, editingId);
      bumpData();
      goBack();
    }
  };

  if (!loaded) return <Screen back title="Task"><Txt>Loading…</Txt></Screen>;
  if (missing) return <Screen back title="Task"><Txt>This task no longer exists.</Txt></Screen>;
  const now = today();

  return (
    <Screen back title={editingId ? 'Edit task' : 'New task'} padBottom={60}>
      <Input value={title} onChangeText={setTitle} placeholder="What needs doing?" big autoFocus={!editingId} />

      <Field label="Space">
        <ChipRow>
          {workspaces.map((w) => (
            <Chip
              key={w.id}
              emoji={w.emoji}
              label={w.name}
              color={w.color}
              selected={wsId === w.id}
              onPress={() => {
                setWorkspaceId(w.id);
                setProjectId(null);
              }}
            />
          ))}
        </ChipRow>
      </Field>

      {projects.length > 0 && (
        <Field label="Project">
          <ChipRow>
            <Chip label="No project" selected={projectId === null} onPress={() => setProjectId(null)} />
            {projects
              .filter((p) => !p.archived || p.id === projectId)
              .map((p) => (
                <Chip key={p.id} emoji={p.emoji} label={p.name} selected={projectId === p.id} onPress={() => setProjectId(p.id)} />
              ))}
          </ChipRow>
        </Field>
      )}

      <Field label="Status">
        <Segmented
          value={status}
          onChange={setStatus}
          options={[
            { key: 'todo', label: 'To do' },
            { key: 'doing', label: 'Doing', color: c.warn },
            { key: 'done', label: 'Done', color: c.income },
          ]}
        />
      </Field>

      <Field label="Priority">
        <Row gap={8}>
          {PRIORITIES.map((p) => (
            <Chip key={p.key} label={p.label} color={p.color} selected={priority === p.key} onPress={() => setPriority(p.key)} />
          ))}
        </Row>
      </Field>

      <Field label="Due">
        <ChipRow>
          <Chip label="Today" selected={dueDate === now} onPress={() => setDueDate(now)} />
          <Chip label="Tomorrow" selected={dueDate === addDays(now, 1)} onPress={() => setDueDate(addDays(now, 1))} />
          <Chip label="Next week" selected={dueDate === addDays(now, 7)} onPress={() => setDueDate(addDays(now, 7))} />
          <Chip label="No date" selected={dueDate === null} onPress={() => setDueDate(null)} />
        </ChipRow>
        <DateField value={dueDate} onChange={setDueDate} optional placeholder="Pick a date" />
        {dueDate ? <TimeField value={dueTime} onChange={setDueTime} placeholder="Add a time to get a reminder" /> : null}
      </Field>

      <Field label={`Checklist${items.length ? ` · ${items.filter((i) => i.done).length}/${items.length}` : ''}`}>
        <View style={{ gap: 6 }}>
          {items.map((it) => (
            <Row key={it.key} gap={10}>
              <Pressable
                hitSlop={8}
                role="checkbox"
                aria-checked={!!it.done}
                onPress={() => setItems((xs) => xs.map((x) => (x.key === it.key ? { ...x, done: x.done ? 0 : 1 } : x)))}
              >
                <Ionicons name={it.done ? 'checkbox' : 'square-outline'} size={22} color={it.done ? c.income : c.muted} />
              </Pressable>
              <TextInput
                value={it.title}
                onChangeText={(t) => setItems((xs) => xs.map((x) => (x.key === it.key ? { ...x, title: t } : x)))}
                style={{
                  flex: 1,
                  fontFamily: fonts.body,
                  fontSize: 15,
                  color: it.done ? c.muted : c.text,
                  textDecorationLine: it.done ? 'line-through' : 'none',
                  paddingVertical: 6,
                }}
              />
              <Pressable hitSlop={8} aria-label="Remove item" onPress={() => setItems((xs) => xs.filter((x) => x.key !== it.key))}>
                <Ionicons name="close" size={18} color={c.muted} />
              </Pressable>
            </Row>
          ))}
          <Row gap={10}>
            <Ionicons name="add" size={22} color={c.accent} />
            <TextInput
              value={newItem}
              onChangeText={setNewItem}
              onSubmitEditing={addItem}
              submitBehavior="submit"
              placeholder="Add a step"
              placeholderTextColor={c.muted}
              style={{ flex: 1, fontFamily: fonts.body, fontSize: 15, color: c.text, paddingVertical: 6 }}
            />
          </Row>
        </View>
      </Field>

      <Field label="Notes">
        <Input value={notes} onChangeText={setNotes} placeholder="Details, links, who to call…" multiline />
      </Field>

      <Button label="Save" icon="checkmark" onPress={save} style={{ marginTop: 8 }} />
      {editingId ? <Button label="Delete task" variant="danger" icon="trash-outline" onPress={remove} /> : null}
    </Screen>
  );
}
