import { type ReactNode, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, space, type, type TypeVariant } from '@/theme/typography';
import { tagColors } from '@/theme/colors';
import { formatDate, formatTime, fromISODate, toISODate } from '@/lib/dates';
import { formatMoney, parseMoney, toInputText } from '@/lib/money';
import { useMoneyFormat } from '@/lib/store';
import { EMOJI_CHOICES } from '@/data/defaults';

export type IconName = keyof typeof Ionicons.glyphMap;

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

/* ---------- Text ---------- */

export function Txt({
  v = 'body',
  color,
  style,
  children,
  numberOfLines,
  center,
}: {
  v?: TypeVariant;
  color?: string;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
  center?: boolean;
}) {
  const { c } = useTheme();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[type[v], { color: color ?? (v === 'small' || v === 'tiny' ? c.textSoft : c.text) }, center && { textAlign: 'center' }, style]}
    >
      {children}
    </Text>
  );
}

export function Amount({
  value,
  kind,
  sign,
  v = 'amount',
  style,
  compact,
}: {
  value: number;
  kind?: 'income' | 'expense' | 'transfer' | 'neutral';
  sign?: boolean;
  v?: TypeVariant;
  style?: StyleProp<TextStyle>;
  compact?: boolean;
}) {
  const { c } = useTheme();
  const fmt = useMoneyFormat();
  const color = kind === 'income' ? c.income : kind === 'expense' ? c.expense : kind === 'transfer' ? c.textSoft : c.text;
  const shown = kind === 'expense' && sign ? -Math.abs(value) : value;
  return (
    <Text style={[type[v], { color, fontFamily: v === 'amount' ? fonts.bodyHeavy : type[v].fontFamily }, style]}>
      {formatMoney(shown, fmt, { sign: sign && kind === 'income', compact })}
    </Text>
  );
}

/* ---------- Layout ---------- */

export function Screen({
  title,
  subtitle,
  right,
  back,
  children,
  scroll = true,
  padBottom = 120,
}: {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  back?: boolean;
  children: ReactNode;
  scroll?: boolean;
  padBottom?: number;
}) {
  const { c } = useTheme();
  const header =
    title || back ? (
      <View style={styles.header}>
        {back && (
          <Pressable
            aria-label="Go back"
            hitSlop={12}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={[styles.backBtn, { backgroundColor: c.card, borderColor: c.border }]}
          >
            <Ionicons name="chevron-back" size={20} color={c.text} />
          </Pressable>
        )}
        <View style={{ flex: 1 }}>
          {title ? <Txt v={back ? 'h2' : 'h1'}>{title}</Txt> : null}
          {subtitle ? <Txt v="small">{subtitle}</Txt> : null}
        </View>
        {right}
      </View>
    ) : null;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.bg }}>
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: space.lg, paddingBottom: padBottom, gap: space.md }}
        >
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, padding: space.lg, gap: space.md }}>
          {header}
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  onPress,
  tint,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  tint?: string;
}) {
  const { c, isDark } = useTheme();
  const base = [
    styles.card,
    {
      backgroundColor: tint ?? c.card,
      borderColor: c.border,
      shadowColor: c.shadow,
      shadowOpacity: isDark ? 0.25 : 0.07,
    },
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [base, pressed && { transform: [{ scale: 0.985 }], opacity: 0.92 }]}
    >
      {children}
    </Pressable>
  );
}

export function Row({ children, style, gap = space.sm }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function SectionTitle({ title, action }: { title: string; action?: { label: string; onPress: () => void } }) {
  const { c } = useTheme();
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: space.sm }}>
      <Txt v="h2">{title}</Txt>
      {action && (
        <Pressable hitSlop={10} onPress={action.onPress}>
          <Txt v="small" color={c.accent} style={{ fontFamily: fonts.bodyBold }}>
            {action.label}
          </Txt>
        </Pressable>
      )}
    </Row>
  );
}

export function Divider() {
  const { c } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border, marginVertical: space.xs }} />;
}

/* ---------- Controls ---------- */

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  small,
  disabled,
  style,
}: {
  label: string;
  /** May return a promise: further taps are ignored until it settles, so a save can't run twice. */
  onPress: () => void | Promise<unknown>;
  variant?: 'primary' | 'soft' | 'ghost' | 'danger';
  icon?: IconName;
  small?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const bg = variant === 'primary' ? c.accent : variant === 'soft' ? c.accentSoft : variant === 'danger' ? c.expenseSoft : 'transparent';
  const fg = variant === 'primary' ? c.onAccent : variant === 'danger' ? c.expense : c.accent;
  // A ref (not state) so two taps landing in the same frame both see the flag.
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const press = () => {
    if (busyRef.current) return;
    tap();
    const result = onPress();
    if (result && typeof (result as Promise<unknown>).finally === 'function') {
      busyRef.current = true;
      setBusy(true);
      (result as Promise<unknown>).finally(() => {
        busyRef.current = false;
        setBusy(false);
      });
    }
  };
  return (
    <Pressable
      disabled={disabled || busy}
      onPress={press}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg, opacity: disabled || busy ? 0.45 : pressed ? 0.85 : 1 },
        variant === 'ghost' && { borderWidth: 1.5, borderColor: c.border },
        pressed && { transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={small ? 16 : 18} color={fg} />}
      <Text style={[small ? type.small : type.bodyStrong, { color: fg, fontFamily: fonts.bodyBold }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, color }: { icon: IconName; onPress: () => void; label: string; color?: string }) {
  const { c } = useTheme();
  return (
    <Pressable
      aria-label={label}
      hitSlop={8}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.iconBtn, { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.7 : 1 }]}
    >
      <Ionicons name={icon} size={20} color={color ?? c.text} />
    </Pressable>
  );
}

export function FAB({ onPress, icon = 'add', label }: { onPress: () => void; icon?: IconName; label: string }) {
  const { c } = useTheme();
  return (
    <Pressable
      aria-label={label}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.fab,
        { backgroundColor: c.accent, shadowColor: c.shadow, transform: [{ scale: pressed ? 0.94 : 1 }] },
      ]}
    >
      <Ionicons name={icon} size={28} color={c.onAccent} />
    </Pressable>
  );
}

export function Chip({
  label,
  emoji,
  selected,
  onPress,
  color,
}: {
  label: string;
  emoji?: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
}) {
  const { c } = useTheme();
  const accent = color ?? c.accent;
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress?.();
      }}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? accent : c.card,
          borderColor: selected ? accent : c.border,
        },
      ]}
    >
      {emoji ? <Text style={{ fontSize: 15 }}>{emoji}</Text> : null}
      <Text style={[type.small, { color: selected ? c.onAccent : c.text, fontFamily: fonts.bodyBold }]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: space.sm, paddingVertical: 2 }}>
      {children}
    </ScrollView>
  );
}

export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string; color?: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  const { c } = useTheme();
  return (
    <View style={[styles.segment, { backgroundColor: c.cardAlt }]}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => {
              tap();
              onChange(o.key);
            }}
            style={[styles.segmentItem, active && { backgroundColor: c.card, shadowColor: c.shadow, shadowOpacity: 0.08, shadowRadius: 6, elevation: 1 }]}
          >
            <Text style={[type.small, { fontFamily: fonts.bodyBold, color: active ? o.color ?? c.text : c.textSoft }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Form fields ---------- */

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Txt v="tiny" style={{ textTransform: 'uppercase' }}>
        {label}
      </Txt>
      {children}
      {hint ? <Txt v="small">{hint}</Txt> : null}
    </View>
  );
}

export function Input(props: TextInputProps & { big?: boolean }) {
  const { c } = useTheme();
  const { big, style, ...rest } = props;
  return (
    <TextInput
      placeholderTextColor={c.muted}
      {...rest}
      style={[
        styles.input,
        { backgroundColor: c.card, borderColor: c.border, color: c.text },
        big && { fontSize: 20, fontFamily: fonts.bodyBold },
        props.multiline && { minHeight: 90, textAlignVertical: 'top', paddingTop: 12 },
        style,
      ]}
    />
  );
}

/** Money input that works in minor units but lets people type naturally. */
export function AmountInput({ value, onChange, autoFocus }: { value: number; onChange: (minor: number) => void; autoFocus?: boolean }) {
  const { c } = useTheme();
  const fmt = useMoneyFormat();
  const [text, setText] = useState(() => toInputText(value));
  return (
    <View style={[styles.amountWrap, { backgroundColor: c.card, borderColor: c.border }]}>
      <Text style={[type.h2, { color: c.muted }]}>{fmt.symbol}</Text>
      <TextInput
        value={text}
        autoFocus={autoFocus}
        onChangeText={(t) => {
          setText(t);
          onChange(parseMoney(t) ?? 0);
        }}
        keyboardType="decimal-pad"
        placeholder="0"
        placeholderTextColor={c.muted}
        style={[type.hero, { flex: 1, minWidth: 0, color: c.text, fontFamily: fonts.bodyHeavy, paddingVertical: 6 }]}
      />
    </View>
  );
}

export function ToggleRow({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme();
  return (
    <Row style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
      <View style={{ flex: 1, paddingRight: space.md }}>
        <Txt v="bodyStrong">{label}</Txt>
        {sub ? <Txt v="small">{sub}</Txt> : null}
      </View>
      <Switch
        value={value}
        onValueChange={(v) => {
          tap();
          onChange(v);
        }}
        trackColor={{ true: c.accent, false: c.border }}
        thumbColor={c.card}
      />
    </Row>
  );
}

function PickerButton({ text, icon, onPress, onClear, placeholder }: { text: string | null; icon: IconName; onPress: () => void; onClear?: () => void; placeholder: string }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} style={[styles.input, styles.pickerBtn, { backgroundColor: c.card, borderColor: c.border }]}>
      <Ionicons name={icon} size={18} color={c.accent} />
      <Text style={[type.body, { color: text ? c.text : c.muted, flex: 1 }]}>{text ?? placeholder}</Text>
      {text && onClear ? (
        <Pressable hitSlop={10} onPress={onClear} aria-label="Clear">
          <Ionicons name="close-circle" size={18} color={c.muted} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

/** Date picker field. `value` is 'YYYY-MM-DD' or null when optional and empty. */
export function DateField({ value, onChange, optional, placeholder = 'Pick a date' }: { value: string | null; onChange: (v: string | null) => void; optional?: boolean; placeholder?: string }) {
  const { c } = useTheme();
  const [iosOpen, setIosOpen] = useState(false);
  if (Platform.OS === 'web') {
    return (
      <Input
        value={value ?? ''}
        placeholder="YYYY-MM-DD"
        onChangeText={(t) => onChange(/^\d{4}-\d{2}-\d{2}$/.test(t) ? t : t === '' && optional ? null : value)}
      />
    );
  }
  const current = value ? fromISODate(value) : new Date();
  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode: 'date',
        onChange: (e, d) => {
          if (e.type === 'set' && d) onChange(toISODate(d));
        },
      });
    } else setIosOpen((o) => !o);
  };
  return (
    <View>
      <PickerButton text={value ? formatDate(value) : null} icon="calendar-outline" onPress={open} onClear={optional ? () => onChange(null) : undefined} placeholder={placeholder} />
      {iosOpen && (
        <DateTimePicker
          value={current}
          mode="date"
          display="inline"
          accentColor={c.accent}
          onChange={(_, d) => {
            if (d) onChange(toISODate(d));
            setIosOpen(false);
          }}
        />
      )}
    </View>
  );
}

/** Time picker field. `value` is 'HH:MM' or null. */
export function TimeField({ value, onChange, placeholder = 'Add a time' }: { value: string | null; onChange: (v: string | null) => void; placeholder?: string }) {
  const [iosOpen, setIosOpen] = useState(false);
  if (Platform.OS === 'web') {
    return <Input value={value ?? ''} placeholder="HH:MM" onChangeText={(t) => onChange(/^\d{2}:\d{2}$/.test(t) ? t : t === '' ? null : value)} />;
  }
  const base = new Date();
  if (value) {
    const [h, m] = value.split(':').map(Number);
    base.setHours(h, m, 0, 0);
  } else base.setHours(9, 0, 0, 0);
  const toHHMM = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: base,
        mode: 'time',
        onChange: (e, d) => {
          if (e.type === 'set' && d) onChange(toHHMM(d));
        },
      });
    } else setIosOpen((o) => !o);
  };
  return (
    <View>
      <PickerButton text={value ? formatTime(value) : null} icon="alarm-outline" onPress={open} onClear={() => onChange(null)} placeholder={placeholder} />
      {iosOpen && (
        <DateTimePicker
          value={base}
          mode="time"
          display="spinner"
          onChange={(_, d) => {
            if (d) onChange(toHHMM(d));
            setIosOpen(false);
          }}
        />
      )}
    </View>
  );
}

export function EmojiPicker({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {EMOJI_CHOICES.map((e) => (
        <Pressable
          key={e}
          onPress={() => {
            tap();
            onChange(e);
          }}
          style={[styles.emojiCell, { backgroundColor: value === e ? c.accentSoft : c.card, borderColor: value === e ? c.accent : c.border }]}
        >
          <Text style={{ fontSize: 20 }}>{e}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const { c } = useTheme();
  return (
    <Row gap={10} style={{ flexWrap: 'wrap' }}>
      {tagColors.map((col) => (
        <Pressable
          key={col}
          aria-label={`Colour ${col}`}
          onPress={() => {
            tap();
            onChange(col);
          }}
          style={[styles.swatch, { backgroundColor: col, borderColor: value === col ? c.text : 'transparent' }]}
        />
      ))}
    </Row>
  );
}

/* ---------- Display ---------- */

export function ProgressBar({ fill, color, height = 8 }: { fill: number; color?: string; height?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ height, borderRadius: height, backgroundColor: c.cardAlt, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(Math.max(0, Math.min(1, fill)) * 100)}%`, height: '100%', borderRadius: height, backgroundColor: color ?? c.accent }} />
    </View>
  );
}

export function Ring({ fill, size = 64, stroke = 8, color, children }: { fill: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const { c } = useTheme();
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, fill));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.cardAlt} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color ?? c.accent}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circ * f} ${circ}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

export function EmptyState({ emoji, title, line, action }: { emoji: string; title: string; line?: string; action?: { label: string; onPress: () => void } }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: space.xl, gap: space.sm }}>
      <Text style={{ fontSize: 40 }}>{emoji}</Text>
      <Txt v="h3" center>
        {title}
      </Txt>
      {line ? (
        <Txt v="small" center>
          {line}
        </Txt>
      ) : null}
      {action ? <Button label={action.label} onPress={action.onPress} variant="soft" small style={{ marginTop: space.sm }} /> : null}
    </Card>
  );
}

export function ListRow({
  emoji,
  emojiBg,
  title,
  subtitle,
  right,
  onPress,
  onLongPress,
}: {
  emoji?: string;
  emojiBg?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      disabled={!onPress && !onLongPress}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.listRow, pressed && { opacity: 0.7 }]}
    >
      {emoji ? (
        <View style={[styles.emojiBubble, { backgroundColor: emojiBg ?? c.cardAlt }]}>
          <Text style={{ fontSize: 18 }}>{emoji}</Text>
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Txt v="bodyStrong" numberOfLines={1}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt v="small" numberOfLines={1}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
    </Pressable>
  );
}

export function Pill({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill }}>
      <Text style={[type.tiny, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.xs },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  card: {
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 2,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
  },
  buttonSmall: { paddingVertical: 8, paddingHorizontal: 14 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  segment: { flexDirection: 'row', borderRadius: radius.pill, padding: 4 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: radius.pill },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  pickerBtn: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  amountWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  emojiCell: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 3 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10 },
  emojiBubble: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
