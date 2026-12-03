export const BACKUP_APP = 'everything';
export const BACKUP_VERSION = 1;

export type Row = Record<string, string | number | null>;

export type Backup = {
  app: typeof BACKUP_APP;
  version: number;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, Row[]>;
};

export function buildBackup(tables: Record<string, Row[]>, schemaVersion: number, now = new Date()): Backup {
  return { app: BACKUP_APP, version: BACKUP_VERSION, schemaVersion, exportedAt: now.toISOString(), tables };
}

/** Checks a parsed file really is one of our backups; returns a reason when it is not. */
export function validateBackup(data: unknown, knownTables: readonly string[], currentSchema: number): { ok: true; backup: Backup } | { ok: false; reason: string } {
  if (!data || typeof data !== 'object') return { ok: false, reason: 'This file is not a backup.' };
  const b = data as Partial<Backup>;
  if (b.app !== BACKUP_APP) return { ok: false, reason: 'This file is not an Everything backup.' };
  if (typeof b.schemaVersion !== 'number' || b.schemaVersion > currentSchema) {
    return { ok: false, reason: 'This backup comes from a newer version of the app. Update the app first.' };
  }
  if (!b.tables || typeof b.tables !== 'object') return { ok: false, reason: 'The backup has no data in it.' };
  for (const [name, rows] of Object.entries(b.tables)) {
    if (!knownTables.includes(name)) return { ok: false, reason: `Unknown table "${name}" in backup.` };
    if (!Array.isArray(rows)) return { ok: false, reason: `Table "${name}" is damaged.` };
  }
  return { ok: true, backup: b as Backup };
}

/** Column names are only ever taken from our own known table list and validated as identifiers. */
export function insertStatement(table: string, row: Row): { sql: string; params: (string | number | null)[] } {
  const cols = Object.keys(row).filter((c) => /^[a-z_][a-z0-9_]*$/i.test(c));
  return {
    sql: `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
    params: cols.map((c) => row[c] ?? null),
  };
}

export function backupFileName(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `everything-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}
