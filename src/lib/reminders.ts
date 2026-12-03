import type { SQLiteDatabase } from 'expo-sqlite';
import { cancelReminder, scheduleAt, scheduleMonthly } from './notifications';
import { formatMoney, type MoneyFormat } from './money';
import { getTask, setTaskNotification, listTasks } from '@/db/tasks';
import { getLoan, getRecurring, listLoans, listRecurring, setLoanNotification, setRecurringNotification } from '@/db/money';

/** Keeps a task's reminder in step with its due date/time and status. */
export async function syncTaskReminder(db: SQLiteDatabase, taskId: number, enabled: boolean) {
  const t = await getTask(db, taskId);
  if (!t) return;
  await cancelReminder(t.notification_id);
  let id: string | null = null;
  if (enabled && t.status !== 'done' && t.due_date && t.due_time) {
    id = await scheduleAt(`${t.workspace_emoji} ${t.title}`, t.project_name ? `Due now · ${t.project_name}` : 'Due now', t.due_date, t.due_time);
  }
  await setTaskNotification(db, taskId, id);
}

/** Reminds at 9am on the loan's due date while it is unsettled. */
export async function syncLoanReminder(db: SQLiteDatabase, loanId: number, enabled: boolean, fmt: MoneyFormat) {
  const l = await getLoan(db, loanId);
  if (!l) return;
  await cancelReminder(l.notification_id);
  let id: string | null = null;
  if (enabled && !l.settled && l.due_date) {
    const left = formatMoney(l.principal - l.paid, fmt);
    const title = l.direction === 'borrowed' ? `Repay ${l.person} today` : `${l.person} is due to pay you back`;
    id = await scheduleAt(title, `${left} remaining`, l.due_date, '09:00');
  }
  await setLoanNotification(db, loanId, id);
}

export async function syncRecurringReminder(db: SQLiteDatabase, recurringId: number, enabled: boolean, fmt: MoneyFormat) {
  const r = await getRecurring(db, recurringId);
  if (!r) return;
  await cancelReminder(r.notification_id);
  let id: string | null = null;
  if (enabled && r.active && r.remind) {
    const title = r.is_salary ? `💰 Payday: ${r.title}` : r.kind === 'income' ? `💰 ${r.title}` : `🧾 ${r.title} is due`;
    const body = r.is_salary
      ? `Did your salary arrive? Open Everything to mark it received (${formatMoney(r.amount, fmt)}).`
      : `${formatMoney(r.amount, fmt)} · tap to record it`;
    id = await scheduleMonthly(title, body, r.day_of_month);
  }
  await setRecurringNotification(db, recurringId, id);
}

/** Re-creates every reminder, e.g. after a restore or when reminders are switched back on. */
export async function rescheduleAll(db: SQLiteDatabase, opts: { tasks: boolean; money: boolean; fmt: MoneyFormat }) {
  const tasks = await listTasks(db, {});
  for (const t of tasks) await syncTaskReminder(db, t.id, opts.tasks);
  for (const l of await listLoans(db)) await syncLoanReminder(db, l.id, opts.money, opts.fmt);
  for (const r of await listRecurring(db)) await syncRecurringReminder(db, r.id, opts.money, opts.fmt);
}
