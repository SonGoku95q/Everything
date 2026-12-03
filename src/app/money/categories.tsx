import { useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { Button, Card, EmojiPicker, Field, Input, ListRow, Screen, Segmented, IconButton } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { deleteCategory, listCategories, saveCategory, type Category } from '@/db/money';
import { bumpData } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';

export default function Categories() {
  const db = useSQLiteContext();
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('✨');
  const { data } = useData((d) => listCategories(d, kind), [kind]);

  const reset = () => {
    setEditing(null);
    setName('');
    setEmoji('✨');
  };

  const save = async () => {
    if (!name.trim()) return notify('Name the category');
    await saveCategory(db, { id: editing?.id, name: name.trim(), emoji, kind });
    bumpData();
    reset();
  };

  const remove = async (cat: Category) => {
    if (await confirm(`Delete “${cat.name}”?`, 'Past transactions keep their amounts but lose this category. Its budget is removed.')) {
      await deleteCategory(db, cat.id);
      bumpData();
      if (editing?.id === cat.id) reset();
    }
  };

  return (
    <Screen back title="Categories">
      <Segmented
        value={kind}
        onChange={(k) => {
          setKind(k);
          reset();
        }}
        options={[
          { key: 'expense', label: 'Spending' },
          { key: 'income', label: 'Income' },
        ]}
      />
      <Card style={{ gap: 12 }}>
        <Field label={editing ? 'Edit category' : 'New category'}>
          <Input value={name} onChangeText={setName} placeholder="e.g. Car maintenance" />
        </Field>
        <EmojiPicker value={emoji} onChange={setEmoji} />
        <Button label={editing ? 'Save changes' : 'Add category'} icon="checkmark" onPress={save} />
        {editing ? <Button label="Cancel" variant="ghost" onPress={reset} /> : null}
      </Card>
      <Card style={{ paddingVertical: 4 }}>
        {(data ?? []).map((cat) => (
          <ListRow
            key={cat.id}
            emoji={cat.emoji}
            title={cat.name}
            onPress={() => {
              setEditing(cat);
              setName(cat.name);
              setEmoji(cat.emoji);
            }}
            right={<IconButton icon="trash-outline" label={`Delete ${cat.name}`} onPress={() => remove(cat)} />}
          />
        ))}
      </Card>
    </Screen>
  );
}
