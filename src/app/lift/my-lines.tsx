import { useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, Card, Chip, EmptyState, Field, IconButton, Input, Row, Screen, Txt } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { deleteQuote, listMyLines, saveMyLine } from '@/db/quotes';
import { MOODS } from '@/data/quotes';
import { bumpData } from '@/lib/store';
import { confirm, notify } from '@/lib/confirm';

export default function MyLines() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [mood, setMood] = useState<string>('any');
  const { data } = useData((d) => listMyLines(d));

  const add = async () => {
    if (!text.trim()) return notify('Write your line first');
    await saveMyLine(db, { text: text.trim(), author: author.trim(), mood });
    setText('');
    setAuthor('');
    bumpData();
  };

  return (
    <Screen back title="My lines" subtitle="Words that work for you: a verse, a dua, something someone told you">
      <Card style={{ gap: 12 }}>
        <Field label="Your line">
          <Input value={text} onChangeText={setText} placeholder="e.g. Ammi says: everything will be fine, beta." multiline />
        </Field>
        <Field label="Who said it (optional)">
          <Input value={author} onChangeText={setAuthor} placeholder="Name" />
        </Field>
        <Field label="Show it when I’m feeling">
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            <Chip label="Any time" selected={mood === 'any'} onPress={() => setMood('any')} />
            {MOODS.map((m) => (
              <Chip key={m.key} emoji={m.emoji} label={m.label} selected={mood === m.key} onPress={() => setMood(m.key)} />
            ))}
          </Row>
        </Field>
        <Button label="Add line" icon="add" onPress={add} />
      </Card>

      {data && data.length === 0 && <EmptyState emoji="✍️" title="Nothing here yet" line="Your lines will show up in Lift alongside the others, a little more often." />}
      {(data ?? []).map((q) => (
        <Card key={q.id} style={{ gap: 6 }}>
          <Txt v="quote" style={{ fontSize: 17, lineHeight: 25 }}>
            “{q.text}”
          </Txt>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt v="small">
              {[q.author && `— ${q.author}`, MOODS.find((m) => m.key === q.mood)?.label ?? 'Any time'].filter(Boolean).join(' · ')}
            </Txt>
            <IconButton
              icon="trash-outline"
              label="Delete line"
              color={c.expense}
              onPress={async () => {
                if (await confirm('Delete this line?', q.text)) {
                  await deleteQuote(db, q.id);
                  bumpData();
                }
              }}
            />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
