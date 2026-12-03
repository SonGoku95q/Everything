import { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/typography';
import { tap } from './ui';

/** One-line "type and press enter" task adder. */
export function QuickAdd({ placeholder, onAdd }: { placeholder: string; onAdd: (title: string) => Promise<void> | void }) {
  const { c } = useTheme();
  const [text, setText] = useState('');
  const busy = useRef(false);
  const submit = async () => {
    const t = text.trim();
    // Ignore a second Enter/tap while the first add is still saving.
    if (!t || busy.current) return;
    busy.current = true;
    tap();
    setText('');
    try {
      await onAdd(t);
    } finally {
      busy.current = false;
    }
  };
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: c.card,
        borderColor: c.border,
        borderWidth: 1,
        borderRadius: radius.pill,
        paddingLeft: 16,
        paddingRight: 6,
      }}
    >
      <TextInput
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        returnKeyType="done"
        submitBehavior="submit"
        style={{ flex: 1, fontFamily: fonts.body, fontSize: 16, color: c.text, paddingVertical: 12 }}
      />
      <Pressable
        onPress={submit}
        aria-label="Add task"
        style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: text.trim() ? c.accent : c.cardAlt, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="arrow-up" size={20} color={text.trim() ? c.onAccent : c.muted} />
      </Pressable>
    </View>
  );
}
