/** Dates are stored as local 'YYYY-MM-DD' strings and months as 'YYYY-MM'. */

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function today(now: Date = new Date()): string {
  return toISODate(now);
}

export function monthKey(date: string | Date): string {
  const s = typeof date === 'string' ? date : toISODate(date);
  return s.slice(0, 7);
}

export function daysInMonth(year: number, month1: number): number {
  return new Date(year, month1, 0).getDate();
}

export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function addDays(date: string, delta: number): string {
  const d = fromISODate(date);
  d.setDate(d.getDate() + delta);
  return toISODate(d);
}

/** First and last day of a 'YYYY-MM' month, inclusive. */
export function monthRange(month: string): { start: string; end: string } {
  const [y, m] = month.split('-').map(Number);
  return { start: `${month}-01`, end: `${month}-${pad(daysInMonth(y, m))}` };
}

export function daysBetween(from: string, to: string): number {
  const ms = fromISODate(to).getTime() - fromISODate(from).getTime();
  return Math.round(ms / 86_400_000);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatMonth(month: string, long = true): string {
  const [y, m] = month.split('-').map(Number);
  return `${(long ? MONTHS_LONG : MONTHS)[m - 1]} ${y}`;
}

export function shortMonth(month: string): string {
  return MONTHS[Number(month.split('-')[1]) - 1];
}

/** "Wed, 3 Dec" (year added when it is not this year). */
export function formatDate(date: string, now: Date = new Date()): string {
  const d = fromISODate(date);
  const base = `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === now.getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

/** "Today", "Tomorrow", "Yesterday", "in 4 days", "3 days ago", or a date. */
export function relativeDay(date: string, now: Date = new Date()): string {
  const diff = daysBetween(today(now), date);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1 && diff < 7) return `in ${diff} days`;
  if (diff < -1 && diff > -7) return `${-diff} days ago`;
  return formatDate(date, now);
}

export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${suffix}`;
}

export function greeting(name: string, now: Date = new Date()): { title: string; line: string } {
  const h = now.getHours();
  const who = name.trim() ? `, ${name.trim()}` : '';
  if (h < 5) return { title: `Still up${who}?`, line: 'Be gentle with yourself tonight 🌙' };
  if (h < 12) return { title: `Good morning${who}`, line: 'A fresh cup, a fresh start ☕' };
  if (h < 17) return { title: `Good afternoon${who}`, line: 'One thing at a time 🌿' };
  if (h < 21) return { title: `Good evening${who}`, line: 'Slow down, you did well today 🕯️' };
  return { title: `Good night${who}`, line: 'Rest is productive too 🌙' };
}

export function nowTimestamp(): string {
  return new Date().toISOString();
}
