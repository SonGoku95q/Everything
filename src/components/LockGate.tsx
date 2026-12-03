import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, Text, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { useApp } from '@/lib/store';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, Txt } from './ui';

const RELOCK_AFTER_MS = 60_000;

/** Covers the app with a lock screen when fingerprint lock is on. */
export function LockGate({ children }: { children: ReactNode }) {
  const enabled = useApp((s) => s.settings.lockEnabled) && Platform.OS !== 'web';
  const { c } = useTheme();
  const [locked, setLocked] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const backgroundedAt = useRef<number | null>(null);

  const unlock = useCallback(async () => {
    try {
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Everything',
        cancelLabel: 'Cancel',
      });
      if (res.success) {
        setError(null);
        setLocked(false);
      } else if (res.error !== 'user_cancel' && res.error !== 'system_cancel') setError('Could not verify. Try again.');
      else setError(null);
    } catch {
      setError('Could not verify. Try again.');
    }
  }, []);

  // Turning the lock off clears any pending lock (adjusting state during render, as React recommends).
  const [prevEnabled, setPrevEnabled] = useState(enabled);
  if (enabled !== prevEnabled) {
    setPrevEnabled(enabled);
    if (!enabled) setLocked(false);
  }

  useEffect(() => {
    // Opening the fingerprint prompt is a side effect; its result sets state asynchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (enabled && locked) unlock();
    // Only prompt when the lock first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, locked]);

  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') backgroundedAt.current = Date.now();
      if (state === 'active' && backgroundedAt.current && Date.now() - backgroundedAt.current > RELOCK_AFTER_MS) {
        setLocked(true);
      }
    });
    return () => sub.remove();
  }, [enabled]);

  if (!enabled || !locked) return <>{children}</>;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
      <Text style={{ fontSize: 56 }}>🔒</Text>
      <Txt v="h1" center>
        Welcome back
      </Txt>
      <Txt v="body" color={c.textSoft} center>
        Your money and plans are tucked away safely.
      </Txt>
      {error ? (
        <Txt v="small" color={c.expense} center>
          {error}
        </Txt>
      ) : null}
      <Button label="Unlock" icon="finger-print" onPress={unlock} style={{ alignSelf: 'stretch', marginTop: 8 }} />
    </View>
  );
}
