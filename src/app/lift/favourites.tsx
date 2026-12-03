import { Pressable, Share } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { Card, EmptyState, Row, Screen, Txt } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { listFavourites, setFavourite } from '@/db/quotes';
import { bumpData } from '@/lib/store';

export default function Favourites() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const { data } = useData((d) => listFavourites(d));

  return (
    <Screen back title="Favourites" subtitle="Lines that helped you before">
      {data && data.length === 0 && <EmptyState emoji="💛" title="No favourites yet" line="Tap the heart on any line in Lift to keep it here." />}
      {(data ?? []).map((q) => (
        <Card key={q.id} tint={c.accentSoft} style={{ gap: 10 }}>
          <Txt v="quote" style={{ fontSize: 18, lineHeight: 26 }}>
            “{q.text}”
          </Txt>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt v="small">{q.author ? `— ${q.author}` : ''}</Txt>
            <Row gap={14}>
              <Pressable
                aria-label="Share"
                hitSlop={8}
                onPress={() => Share.share({ message: q.author ? `“${q.text}”\n— ${q.author}` : `“${q.text}”` }).catch(() => {})}
              >
                <Ionicons name="share-outline" size={20} color={c.textSoft} />
              </Pressable>
              <Pressable
                aria-label="Remove from favourites"
                hitSlop={8}
                onPress={async () => {
                  await setFavourite(db, q, false);
                  bumpData();
                }}
              >
                <Ionicons name="heart" size={20} color={c.expense} />
              </Pressable>
            </Row>
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
