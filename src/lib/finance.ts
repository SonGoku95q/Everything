import { daysBetween, daysInMonth, monthKey, today } from './dates';

/* ---------- Budgets ---------- */

export type BudgetLevel = 'ok' | 'warn' | 'over';

export function budgetStatus(spent: number, limit: number) {
  const ratio = limit > 0 ? spent / limit : spent > 0 ? Infinity : 0;
  const level: BudgetLevel = ratio >= 1 ? (spent > limit ? 'over' : 'warn') : ratio >= 0.8 ? 'warn' : 'ok';
  return {
    ratio,
    level,
    left: limit - spent,
    /** 0..1 for progress bars. */
    fill: Math.max(0, Math.min(1, ratio)),
  };
}

/* ---------- Loans (borrowing & lending) ---------- */

export type LoanDirection = 'borrowed' | 'lent';

export function loanRemaining(principal: number, payments: number[]): number {
  return Math.max(0, principal - payments.reduce((a, b) => a + b, 0));
}

export function loanProgress(principal: number, remaining: number): number {
  if (principal <= 0) return 1;
  return Math.max(0, Math.min(1, (principal - remaining) / principal));
}

export type DueState = { kind: 'none' } | { kind: 'overdue'; days: number } | { kind: 'soon'; days: number } | { kind: 'later'; days: number };

export function dueState(due: string | null | undefined, now: string = today()): DueState {
  if (!due) return { kind: 'none' };
  const d = daysBetween(now, due);
  if (d < 0) return { kind: 'overdue', days: -d };
  if (d <= 7) return { kind: 'soon', days: d };
  return { kind: 'later', days: d };
}

/* ---------- Salary & recurring bills ---------- */

export type RecurringStatus =
  | { kind: 'paid' }
  | { kind: 'due'; dueDate: string; daysLate: number }
  | { kind: 'upcoming'; dueDate: string; daysLeft: number };

/** The date a monthly item falls on in a given month (31st -> 28/29/30 in short months). */
export function dueDateInMonth(dayOfMonth: number, month: string): string {
  const [y, m] = month.split('-').map(Number);
  const day = Math.min(Math.max(1, dayOfMonth), daysInMonth(y, m));
  return `${month}-${String(day).padStart(2, '0')}`;
}

export function recurringStatus(dayOfMonth: number, lastDoneMonth: string | null, now: string = today()): RecurringStatus {
  const month = monthKey(now);
  if (lastDoneMonth && lastDoneMonth >= month) return { kind: 'paid' };
  const dueDate = dueDateInMonth(dayOfMonth, month);
  const diff = daysBetween(now, dueDate);
  if (diff <= 0) return { kind: 'due', dueDate, daysLate: Math.abs(diff) };
  return { kind: 'upcoming', dueDate, daysLeft: diff };
}

/* ---------- Goals ---------- */

export function goalProgress(saved: number, target: number) {
  const fill = target > 0 ? Math.max(0, Math.min(1, saved / target)) : 0;
  return { fill, left: Math.max(0, target - saved), done: target > 0 && saved >= target };
}

/** How much to put aside each month to reach the goal by its deadline. */
export function monthlyNeeded(saved: number, target: number, deadline: string | null, now: string = today()): number | null {
  if (!deadline) return null;
  const left = target - saved;
  if (left <= 0) return 0;
  const [y1, m1] = now.split('-').map(Number);
  const [y2, m2] = deadline.split('-').map(Number);
  const months = Math.max(1, (y2 - y1) * 12 + (m2 - m1) + 1);
  return Math.ceil(left / months);
}
