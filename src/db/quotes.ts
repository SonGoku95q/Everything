import type { SQLiteDatabase } from 'expo-sqlite';
import { nowTimestamp } from '@/lib/dates';

export type SavedQuote = {
  id: number;
  text: string;
  author: string;
  mood: string;
  mine: number;
  favourite: number;
};

export function listMyLines(db: SQLiteDatabase) {
  return db.getAllAsync<SavedQuote>('SELECT * FROM quotes WHERE mine = 1 ORDER BY id DESC');
}

export function listFavourites(db: SQLiteDatabase) {
  return db.getAllAsync<SavedQuote>('SELECT * FROM quotes WHERE favourite = 1 ORDER BY id DESC');
}

export function findQuote(db: SQLiteDatabase, text: string) {
  return db.getFirstAsync<SavedQuote>('SELECT * FROM quotes WHERE text = ?', text);
}

export async function setFavourite(db: SQLiteDatabase, q: { text: string; author: string; mood?: string }, fav: boolean) {
  const existing = await findQuote(db, q.text);
  if (existing) {
    if (!fav && !existing.mine) await db.runAsync('DELETE FROM quotes WHERE id = ?', existing.id);
    else await db.runAsync('UPDATE quotes SET favourite = ? WHERE id = ?', fav ? 1 : 0, existing.id);
    return;
  }
  if (fav) {
    await db.runAsync(
      'INSERT INTO quotes (text, author, mood, mine, favourite, created_at) VALUES (?, ?, ?, 0, 1, ?)',
      q.text, q.author, q.mood ?? 'any', nowTimestamp()
    );
  }
}

export async function saveMyLine(db: SQLiteDatabase, q: { id?: number; text: string; author: string; mood: string }) {
  if (q.id) {
    await db.runAsync('UPDATE quotes SET text = ?, author = ?, mood = ? WHERE id = ?', q.text, q.author, q.mood, q.id);
    return;
  }
  await db.runAsync(
    'INSERT INTO quotes (text, author, mood, mine, favourite, created_at) VALUES (?, ?, ?, 1, 0, ?)',
    q.text, q.author, q.mood, nowTimestamp()
  );
}

export function deleteQuote(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM quotes WHERE id = ?', id);
}
