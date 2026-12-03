import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, Screen, Txt } from '@/components/ui';

const PHASES = [
  { label: 'Breathe in', scale: 1 },
  { label: 'Hold', scale: 1 },
  { label: 'Breathe out', scale: 0.55 },
  { label: 'Hold', scale: 0.55 },
];
const PHASE_SECONDS = 4;
const ROUNDS = 4; // 4 rounds x 16s = about a minute

/** Box breathing: 4 seconds in, hold, out, hold. */
export default function Breathe() {
  const { c } = useTheme();
  const [scale] = useState(() => new Animated.Value(0.55));
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [count, setCount] = useState(PHASE_SECONDS);

  useEffect(() => {
    if (!running) return;
    const phase = PHASES[step % 4];
    Animated.timing(scale, {
      toValue: phase.scale,
      duration: PHASE_SECONDS * 1000,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: true,
    }).start();
    const tick = setInterval(() => setCount((n) => Math.max(1, n - 1)), 1000);
    const next = setTimeout(() => {
      if (step + 1 >= ROUNDS * 4) {
        setRunning(false);
        setStep(ROUNDS * 4);
      } else {
        setCount(PHASE_SECONDS);
        setStep(step + 1);
      }
    }, PHASE_SECONDS * 1000);
    return () => {
      clearInterval(tick);
      clearTimeout(next);
    };
  }, [running, step, scale]);

  const finished = !running && step >= ROUNDS * 4;
  const label = running ? PHASES[step % 4].label : finished ? 'Well done 🌿' : 'Ready when you are';

  return (
    <Screen back title="Breathe with me" scroll={false}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 32 }}>
        <View style={{ width: 260, height: 260, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View
            style={{
              position: 'absolute',
              width: 260,
              height: 260,
              borderRadius: 130,
              backgroundColor: c.accentSoft,
              transform: [{ scale }],
            }}
          />
          <Animated.View
            style={{
              position: 'absolute',
              width: 180,
              height: 180,
              borderRadius: 90,
              backgroundColor: c.accent,
              opacity: 0.35,
              transform: [{ scale }],
            }}
          />
          <Txt v="h1" center>
            {label}
          </Txt>
          {running ? (
            <Txt v="hero" center color={c.textSoft}>
              {count}
            </Txt>
          ) : null}
        </View>
        <Txt v="body" center color={c.textSoft} style={{ maxWidth: 300 }}>
          {finished
            ? 'Notice how your shoulders feel now. Carry this calm with you.'
            : 'In for 4, hold for 4, out for 4, hold for 4. Four rounds, about a minute.'}
        </Txt>
        {running ? (
          <Txt v="small">
            Round {Math.floor(step / 4) + 1} of {ROUNDS}
          </Txt>
        ) : null}
        <Button
          label={running ? 'Stop' : finished ? 'Again' : 'Start'}
          variant={running ? 'ghost' : 'primary'}
          onPress={() => {
            if (running) setRunning(false);
            else {
              setStep(0);
              setCount(PHASE_SECONDS);
              setRunning(true);
            }
          }}
          style={{ alignSelf: 'stretch' }}
        />
      </View>
    </Screen>
  );
}
