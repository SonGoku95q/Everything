/// <reference types="jest" />
import type { SQLiteDatabase } from 'expo-sqlite';
import { markRecurringDone, type Recurring } from '../src/db/money';

/** Minimal in-memory stand-in for the bits of expo-sqlite markRecurringDone uses. */
function fakeDb() {
  const state = { lastDoneMonth: null as string | null, inserts: 0 };
  const db = {
    withTransactionAsync: async (fn: () => Promise<void>) => fn(),
    getFirstAsync: async () => ({ last_done_month: state.lastDoneMonth }),
    runAsync: async (sql: string, ...args: unknown[]) => {
      if (sql.includes('INSERT INTO transactions')) state.inserts++;
      if (sql.startsWith('UPDATE recurring')) state.lastDoneMonth = args[0] as string;
      return { lastInsertRowId: state.inserts, changes: 1 };
    },
  };
  return { db: db as unknown as SQLiteDatabase, state };
}

const salary = { id: 7, kind: 'income', category_id: 1, title: 'Salary' } as unknown as Recurring;

describe('markRecurringDone', () => {
  it('records the month once, even if called twice (double tap)', async () => {
    const { db, state } = fakeDb();
    const opts = { amount: 2_500_000, accountId: 1, date: '2026-12-03' };
    expect(await markRecurringDone(db, salary, opts)).toBe(true);
    expect(await markRecurringDone(db, salary, opts)).toBe(false);
    expect(state.inserts).toBe(1);
    expect(state.lastDoneMonth).toBe('2026-12');
  });

  it('records again in a new month', async () => {
    const { db, state } = fakeDb();
    await markRecurringDone(db, salary, { amount: 100, accountId: 1, date: '2026-11-30' });
    await markRecurringDone(db, salary, { amount: 100, accountId: 1, date: '2026-12-01' });
    expect(state.inserts).toBe(2);
  });
});
