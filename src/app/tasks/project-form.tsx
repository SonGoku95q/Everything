import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { goBack } from '@/lib/nav';
import { Button, Chip, EmojiPicker, Field, Input, Row, Screen, ToggleRow, Txt } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { deleteProject, getProject, listWorkspaces, pendingNotificationIds, saveProject } from '@/db/tasks';
import { cancelReminder } from '@/lib/notifications';
import { bumpData } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';

export default function ProjectForm() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams<{ id?: string; workspaceId?: string }>();
  const editingId = params.id ? Number(params.id) : undefined;
  const [loaded, setLoaded] = useState(!editingId);
  const [missing, setMissing] = useState(false);
  const [workspaceId, setWorkspaceId] = useState<number | null>(params.workspaceId ? Number(params.workspaceId) : null);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🚀');
  const [note, setNote] = useState('');
  const [archived, setArchived] = useState(false);
  const workspaces = useData((d) => listWorkspaces(d)).data ?? [];

  useEffect(() => {
    if (!editingId) return;
    getProject(db, editingId).then((p) => {
      if (p) {
        setWorkspaceId(p.workspace_id);
        setName(p.name);
        setEmoji(p.emoji);
        setNote(p.note);
        setArchived(!!p.archived);
      }
      setMissing(!p);
      setLoaded(true);
    });
  }, [db, editingId]);

  const save = async () => {
    if (!name.trim()) return notify('Name the project');
    const ws = workspaceId ?? workspaces[0]?.id;
    if (!ws) return notify('Create a space first');
    const id = await saveProject(db, { id: editingId, workspace_id: ws, name: name.trim(), emoji, note: note.trim(), archived: archived ? 1 : 0 });
    bumpData();
    if (editingId) goBack();
    else router.replace({ pathname: '/tasks/project/[id]', params: { id: String(id) } });
  };

  const remove = async () => {
    if (!editingId) return;
    if (!(await confirm(`Delete “${name}”?`, 'All of its tasks will be deleted too.'))) return;
    for (const n of await pendingNotificationIds(db, { projectId: editingId })) await cancelReminder(n);
    await deleteProject(db, editingId);
    bumpData();
    router.dismissTo('/tasks');
  };

  if (!loaded) return <Screen back title="Project"><Txt>Loading…</Txt></Screen>;
  if (missing) return <Screen back title="Project"><Txt>This project no longer exists.</Txt></Screen>;

  return (
    <Screen back title={editingId ? 'Edit project' : 'New project'} padBottom={60}>
      <Field label="Name">
        <Input value={name} onChangeText={setName} placeholder="e.g. Website relaunch, Q1 audit, Learn Urdu calligraphy" autoFocus={!editingId} />
      </Field>
      <Field label="Space">
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          {workspaces.map((w) => (
            <Chip key={w.id} emoji={w.emoji} label={w.name} color={w.color} selected={(workspaceId ?? workspaces[0]?.id) === w.id} onPress={() => setWorkspaceId(w.id)} />
          ))}
        </Row>
      </Field>
      <Field label="Notes">
        <Input value={note} onChangeText={setNote} placeholder="Goal, links, who’s involved…" multiline />
      </Field>
      <Field label="Icon">
        <EmojiPicker value={emoji} onChange={setEmoji} />
      </Field>
      {editingId ? <ToggleRow label="Archived" sub="Finished or on hold" value={archived} onChange={setArchived} /> : null}
      <Button label="Save" icon="checkmark" onPress={save} style={{ marginTop: 8 }} />
      {editingId ? <Button label="Delete project" variant="danger" icon="trash-outline" onPress={remove} /> : null}
    </Screen>
  );
}
