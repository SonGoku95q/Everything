import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { goBack } from '@/lib/nav';
import { Button, ColorPicker, EmojiPicker, Field, Input, Screen, Txt } from '@/components/ui';
import { deleteWorkspace, getWorkspace, pendingNotificationIds, saveWorkspace } from '@/db/tasks';
import { cancelReminder } from '@/lib/notifications';
import { bumpData } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';
import { tagColors } from '@/theme/colors';

export default function WorkspaceForm() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editingId = id ? Number(id) : undefined;
  const [loaded, setLoaded] = useState(!editingId);
  const [missing, setMissing] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🏢');
  const [color, setColor] = useState(tagColors[0]);

  useEffect(() => {
    if (!editingId) return;
    getWorkspace(db, editingId).then((w) => {
      if (w) {
        setName(w.name);
        setEmoji(w.emoji);
        setColor(w.color);
      }
      setMissing(!w);
      setLoaded(true);
    });
  }, [db, editingId]);

  const save = async () => {
    if (!name.trim()) return notify('Name this space', 'e.g. Office, the name of your company, Personal');
    await saveWorkspace(db, { id: editingId, name: name.trim(), emoji, color });
    bumpData();
    goBack();
  };

  const remove = async () => {
    if (!editingId) return;
    if (!(await confirm(`Delete “${name}”?`, 'All its projects and tasks will be deleted too. This can’t be undone.'))) return;
    for (const n of await pendingNotificationIds(db, { workspaceId: editingId })) await cancelReminder(n);
    await deleteWorkspace(db, editingId);
    bumpData();
    router.dismissTo('/tasks');
  };

  if (!loaded) return <Screen back title="Space"><Txt>Loading…</Txt></Screen>;
  if (missing) return <Screen back title="Space"><Txt>This space no longer exists.</Txt></Screen>;

  return (
    <Screen back title={editingId ? 'Edit space' : 'New space'} padBottom={60}>
      <Txt v="small">A space is a part of your life with its own work: your office job, each company you run, or your personal projects.</Txt>
      <Field label="Name">
        <Input value={name} onChangeText={setName} placeholder="e.g. Office, Acme Traders, Personal" autoFocus={!editingId} />
      </Field>
      <Field label="Icon">
        <EmojiPicker value={emoji} onChange={setEmoji} />
      </Field>
      <Field label="Colour">
        <ColorPicker value={color} onChange={setColor} />
      </Field>
      <Button label="Save" icon="checkmark" onPress={save} style={{ marginTop: 8 }} />
      {editingId ? <Button label="Delete space" variant="danger" icon="trash-outline" onPress={remove} /> : null}
    </Screen>
  );
}
