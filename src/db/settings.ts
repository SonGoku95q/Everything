import type { SQLiteDatabase } from 'expo-sqlite';
import type { Grouping } from '@/lib/money';

export type ThemeMode = 'system' | 'light' | 'dark';

export type Settings = {
  name: string;
  themeMode: ThemeMode;
  currencySymbol: string;
  grouping: Grouping;
  lockEnabled: boolean;
  taskReminders: boolean;
  moneyReminders: boolean;
  onlineQuotes: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  themeMode: 'system',
  currencySymbol: 'Rs',
  grouping: 'intl',
  lockEnabled: false,
  taskReminders: true,
  moneyReminders: true,
  onlineQuotes: true,
};

export async function loadSettings(db: SQLiteDatabase): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const out: Settings = { ...DEFAULT_SETTINGS };
  for (const { key, value } of rows) {
    if (!(key in out)) continue;
    try {
      (out as Record<string, unknown>)[key] = JSON.parse(value);
    } catch {
      // ignore a corrupt value and keep the default
    }
  }
  return out;
}

export async function saveSetting<K extends keyof Settings>(db: SQLiteDatabase, key: K, value: Settings[K]) {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    JSON.stringify(value)
  );
}
