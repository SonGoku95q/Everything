import type { SQLiteDatabase } from 'expo-sqlite';
import { TABLES } from './schema';
import { buildBackup, insertStatement, validateBackup, type Row } from '@/lib/backup';

async function schemaVersion(db: SQLiteDatabase) {
  const r = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return r?.user_version ?? 0;
}

export async function exportAll(db: SQLiteDatabase) {
  const tables: Record<string, Row[]> = {};
  for (const t of TABLES) tables[t] = await db.getAllAsync<Row>(`SELECT * FROM ${t}`);
  return buildBackup(tables, await schemaVersion(db));
}

/** Replaces everything in the app with the backup's contents. All-or-nothing. */
export async function importAll(db: SQLiteDatabase, json: string): Promise<{ ok: true; rows: number } | { ok: false; reason: string }> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, reason: 'The file could not be read as a backup.' };
  }
  const check = validateBackup(parsed, TABLES, await schemaVersion(db));
  if (!check.ok) return check;

  let rows = 0;
  await db.execAsync('PRAGMA foreign_keys = OFF');
  try {
    await db.withTransactionAsync(async () => {
      for (const t of [...TABLES].reverse()) await db.runAsync(`DELETE FROM ${t}`);
      for (const t of TABLES) {
        for (const row of check.backup.tables[t] ?? []) {
          const { sql, params } = insertStatement(t, row);
          await db.runAsync(sql, params);
          rows++;
        }
      }
    });
  } finally {
    await db.execAsync('PRAGMA foreign_keys = ON');
  }
  return { ok: true, rows };
}

/** Clears notification ids so reminders get rescheduled fresh on this device. */
export async function clearStoredNotificationIds(db: SQLiteDatabase) {
  await db.execAsync(
    'UPDATE tasks SET notification_id = NULL; UPDATE loans SET notification_id = NULL; UPDATE recurring SET notification_id = NULL;'
  );
}
