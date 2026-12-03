/// <reference types="jest" />
import { buildBackup, insertStatement, validateBackup } from '../src/lib/backup';
import { parseZenQuotes } from '../src/lib/quotesApi';
import { MOODS, QUOTES, pickRandom, quoteOfTheDay, quotesForMood } from '../src/data/quotes';

const TABLES = ['settings', 'accounts', 'transactions'];

describe('backup', () => {
  const backup = buildBackup({ accounts: [{ id: 1, name: 'Cash', opening_balance: 500 }], transactions: [] }, 1, new Date('2026-12-03T10:00:00Z'));

  it('round-trips through JSON and validates', () => {
    const parsed = JSON.parse(JSON.stringify(backup));
    const res = validateBackup(parsed, TABLES, 1);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.backup.tables.accounts[0].name).toBe('Cash');
  });

  it('rejects other files', () => {
    expect(validateBackup(null, TABLES, 1).ok).toBe(false);
    expect(validateBackup({ app: 'other' }, TABLES, 1).ok).toBe(false);
    expect(validateBackup({ ...backup, tables: { hacks: [] } }, TABLES, 1).ok).toBe(false);
    expect(validateBackup({ ...backup, tables: { accounts: 'x' } }, TABLES, 1).ok).toBe(false);
  });

  it('rejects backups from a newer schema', () => {
    expect(validateBackup({ ...backup, schemaVersion: 5 }, TABLES, 1).ok).toBe(false);
  });

  it('builds parameterised inserts and drops odd column names', () => {
    const { sql, params } = insertStatement('accounts', { id: 1, name: 'Cash', 'bad col); DROP': 1 });
    expect(sql).toBe('INSERT INTO accounts (id, name) VALUES (?, ?)');
    expect(params).toEqual([1, 'Cash']);
  });
});

describe('quotes', () => {
  it('has a good collection for every mood', () => {
    for (const m of MOODS) expect(quotesForMood(m.key).length).toBeGreaterThanOrEqual(15);
    expect(QUOTES.length).toBeGreaterThanOrEqual(130);
  });

  it('has no duplicate lines', () => {
    expect(new Set(QUOTES.map((q) => q.text)).size).toBe(QUOTES.length);
  });

  it('keeps the same quote all day', () => {
    expect(quoteOfTheDay('2026-12-03')).toBe(quoteOfTheDay('2026-12-03'));
  });

  it('avoids repeating the last line', () => {
    const pool = [{ text: 'a' }, { text: 'b' }];
    let i = 0;
    const seq = [0, 0, 0.9];
    const pick = pickRandom(pool, 'a', () => seq[i++]);
    expect(pick?.text).toBe('b');
    expect(pickRandom([], 'a')).toBeUndefined();
  });

  it('parses ZenQuotes responses', () => {
    expect(parseZenQuotes([{ q: 'Be kind.', a: 'Someone', h: '' }])).toEqual({ text: 'Be kind.', author: 'Someone' });
    expect(parseZenQuotes([{ q: 'Too many requests. Obtain an auth key for unlimited access.', a: 'zenquotes.io' }])).toBeNull();
    expect(parseZenQuotes({})).toBeNull();
    expect(parseZenQuotes([])).toBeNull();
  });
});
