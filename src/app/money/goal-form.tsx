import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { goBack } from '@/lib/nav';
import { AmountInput, Button, ColorPicker, DateField, EmojiPicker, Field, Input, Screen, Txt } from '@/components/ui';
import { deleteGoal, getGoal, saveGoal } from '@/db/money';
import { bumpData } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';
import { tagColors } from '@/theme/colors';

export default function GoalForm() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editingId = id ? Number(id) : undefined;
  const [loaded, setLoaded] = useState(!editingId);
  const [missing, setMissing] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🎯');
  const [target, setTarget] = useState(0);
  const [deadline, setDeadline] = useState<string | null>(null);
  const [color, setColor] = useState(tagColors[1]);

  useEffect(() => {
    if (!editingId) return;
    getGoal(db, editingId).then((g) => {
      if (g) {
        setName(g.name);
        setEmoji(g.emoji);
        setTarget(g.target);
        setDeadline(g.deadline);
        setColor(g.color);
      }
      setMissing(!g);
      setLoaded(true);
    });
  }, [db, editingId]);

  const save = async () => {
    if (!name.trim()) return notify('Name your goal');
    if (target <= 0) return notify('How much do you need?');
    await saveGoal(db, { id: editingId, name: name.trim(), emoji, target, deadline, color });
    bumpData();
    goBack();
  };

  const remove = async () => {
    if (!editingId) return;
    if (await confirm('Delete this goal?', 'Its saving history is deleted too. Your accounts are not affected.')) {
      await deleteGoal(db, editingId);
      bumpData();
      router.dismissTo('/money/goals');
    }
  };

  if (!loaded) return <Screen back title="Goal"><Txt>Loading…</Txt></Screen>;
  if (missing) return <Screen back title="Goal"><Txt>This goal no longer exists.</Txt></Screen>;

  return (
    <Screen back title={editingId ? 'Edit goal' : 'New goal'} padBottom={60}>
      <Field label="What are you saving for?">
        <Input value={name} onChangeText={setName} placeholder="e.g. Emergency fund, New laptop" autoFocus={!editingId} />
      </Field>
      <Field label="Target amount">
        <AmountInput value={target} onChange={setTarget} />
      </Field>
      <Field label="By when? (optional)" hint="We’ll tell you how much to save each month.">
        <DateField value={deadline} onChange={setDeadline} optional placeholder="No deadline" />
      </Field>
      <Field label="Icon">
        <EmojiPicker value={emoji} onChange={setEmoji} />
      </Field>
      <Field label="Colour">
        <ColorPicker value={color} onChange={setColor} />
      </Field>
      <Button label="Save" icon="checkmark" onPress={save} style={{ marginTop: 8 }} />
      {editingId ? <Button label="Delete goal" variant="danger" icon="trash-outline" onPress={remove} /> : null}
    </Screen>
  );
}
