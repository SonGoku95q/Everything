import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, Share, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/typography';
import { Button, Card, Row, Screen, Txt, tap } from '@/components/ui';
import { useData } from '@/hooks/useData';
import { MOODS, QUOTES, pickRandom, quotesForMood, type Mood } from '@/data/quotes';
import { findQuote, listMyLines, setFavourite } from '@/db/quotes';
import { fetchOnlineQuote } from '@/lib/quotesApi';
import { bumpData, useApp } from '@/lib/store';

type Shown = { text: string; author: string; source: 'builtin' | 'mine' | 'online' };

export default function Lift() {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const onlineAllowed = useApp((s) => s.settings.onlineQuotes);
  const [mood, setMood] = useState<Mood | null>(null);
  const [quote, setQuote] = useState<Shown>(() => ({ ...pickRandom(QUOTES)!, source: 'builtin' }));
  const [fav, setFav] = useState(false);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const fade = useRef(new Animated.Value(1)).current;
  const myLines = useData((d) => listMyLines(d)).data ?? [];

  useEffect(() => {
    findQuote(db, quote.text).then((q) => setFav(!!q?.favourite));
  }, [db, quote.text]);

  const show = useCallback(
    (next: Shown) => {
      Animated.timing(fade, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => {
        setQuote(next);
        Animated.timing(fade, { toValue: 1, duration: 420, useNativeDriver: true }).start();
      });
    },
    [fade]
  );

  const another = (m: Mood | null = mood) => {
    tap();
    setNote(null);
    const mine = myLines
      .filter((l) => !m || l.mood === m || l.mood === 'any')
      .map((l) => ({ text: l.text, author: l.author, source: 'mine' as const }));
    const builtin = (m ? quotesForMood(m) : QUOTES).map((q) => ({ text: q.text, author: q.author, source: 'builtin' as const }));
    const next = pickRandom([...builtin, ...mine, ...mine], quote.text);
    if (next) show(next);
  };

  const fresh = async () => {
    tap();
    setLoading(true);
    setNote(null);
    const q = await fetchOnlineQuote();
    setLoading(false);
    if (q) show({ ...q, source: 'online' });
    else {
      setNote('Couldn’t reach the internet, so here’s one from your collection.');
      another();
    }
  };

  const toggleFav = async () => {
    tap();
    await setFavourite(db, { text: quote.text, author: quote.author, mood: mood ?? 'any' }, !fav);
    setFav(!fav);
    bumpData();
  };

  const share = () => {
    Share.share({ message: quote.author ? `“${quote.text}”\n— ${quote.author}` : `“${quote.text}”` }).catch(() => {});
  };

  const moodInfo = MOODS.find((m) => m.key === mood);

  return (
    <Screen title="Lift" subtitle="A cozy corner for heavy days">
      <Txt v="h3">How are you feeling?</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {MOODS.map((m) => {
          const active = mood === m.key;
          return (
            <Pressable
              key={m.key}
              onPress={() => {
                setMood(m.key);
                another(m.key);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingVertical: 10,
                paddingHorizontal: 14,
                borderRadius: radius.pill,
                borderWidth: 1,
                borderColor: active ? c.accent : c.border,
                backgroundColor: active ? c.accentSoft : c.card,
              }}
            >
              <Text style={{ fontSize: 18 }}>{m.emoji}</Text>
              <Text style={{ fontFamily: fonts.bodyBold, color: c.text, fontSize: 14 }}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Card tint={c.accentSoft} style={{ paddingVertical: 28, paddingHorizontal: 22, gap: 16, minHeight: 260, justifyContent: 'center' }}>
        {moodInfo ? (
          <Txt v="small" color={c.accent} center style={{ fontFamily: fonts.bodyBold }}>
            {moodInfo.hug}
          </Txt>
        ) : null}
        <Animated.View style={{ opacity: fade, gap: 14 }}>
          <Text style={{ fontFamily: fonts.displayBold, fontSize: 56, lineHeight: 56, color: c.accent, opacity: 0.5, marginBottom: -24 }}>“</Text>
          <Txt v="quote">{quote.text}</Txt>
          {quote.author ? (
            <Txt v="bodyStrong" color={c.textSoft}>
              — {quote.author}
            </Txt>
          ) : null}
          {quote.source === 'mine' ? (
            <Txt v="tiny" color={c.accent}>
              FROM YOUR OWN LINES
            </Txt>
          ) : null}
        </Animated.View>
        <Row style={{ justifyContent: 'flex-end' }} gap={4}>
          <RoundIcon icon={fav ? 'heart' : 'heart-outline'} color={fav ? c.expense : c.textSoft} label={fav ? 'Remove from favourites' : 'Save to favourites'} onPress={toggleFav} />
          <RoundIcon icon="share-outline" color={c.textSoft} label="Share" onPress={share} />
        </Row>
      </Card>

      {note ? (
        <Txt v="small" center>
          {note}
        </Txt>
      ) : null}

      <Row gap={8}>
        <Button label="Another one" icon="refresh" onPress={() => another()} style={{ flex: 1 }} />
        {onlineAllowed && (
          <Pressable
            onPress={fresh}
            disabled={loading}
            aria-label="Get a fresh quote from the internet"
            style={{ alignSelf: 'stretch', paddingHorizontal: 18, borderRadius: radius.pill, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }}
          >
            {loading ? <ActivityIndicator color={c.accent} /> : <Ionicons name="globe-outline" size={18} color={c.accent} />}
            <Text style={{ fontFamily: fonts.bodyBold, color: c.accent }}>Fresh</Text>
          </Pressable>
        )}
      </Row>

      <Row gap={10}>
        <Card onPress={() => router.push('/lift/breathe')} style={{ flex: 1, alignItems: 'center', gap: 4, padding: 14 }}>
          <Text style={{ fontSize: 26 }}>🫧</Text>
          <Txt v="small" center>
            Breathe
          </Txt>
        </Card>
        <Card onPress={() => router.push('/lift/favourites')} style={{ flex: 1, alignItems: 'center', gap: 4, padding: 14 }}>
          <Text style={{ fontSize: 26 }}>💛</Text>
          <Txt v="small" center>
            Favourites
          </Txt>
        </Card>
        <Card onPress={() => router.push('/lift/my-lines')} style={{ flex: 1, alignItems: 'center', gap: 4, padding: 14 }}>
          <Text style={{ fontSize: 26 }}>✍️</Text>
          <Txt v="small" center>
            My lines
          </Txt>
        </Card>
      </Row>

      <Card tint={c.cardAlt} style={{ gap: 6 }}>
        <Txt v="h3">Small things that help</Txt>
        <Txt v="small">💧 Drink a glass of water · 🚶 Walk for 5 minutes · ☀️ Step into daylight · 📞 Call someone you love · 🤲 Pray or sit quietly · 😴 Sleep on big decisions</Txt>
      </Card>

      {onlineAllowed ? (
        <Txt v="small" center color={c.muted}>
          Fresh quotes provided by ZenQuotes.io
        </Txt>
      ) : null}
    </Screen>
  );
}

function RoundIcon({ icon, color, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; color: string; label: string; onPress: () => void }) {
  return (
    <Pressable aria-label={label} hitSlop={8} onPress={onPress} style={{ padding: 8 }}>
      <Ionicons name={icon} size={24} color={color} />
    </Pressable>
  );
}
