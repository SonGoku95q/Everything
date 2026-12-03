import type { SQLiteDatabase } from 'expo-sqlite';
import { addMonths, monthKey, monthRange, nowTimestamp, today } from '@/lib/dates';
import type { LoanDirection } from '@/lib/finance';

/* ---------- Types ---------- */

export type Account = {
  id: number;
  name: string;
  type: string;
  emoji: string;
  opening_balance: number;
  archived: number;
  balance: number;
};

export type Category = { id: number; name: string; emoji: string; kind: 'income' | 'expense'; sort: number };

export type TxKind = 'income' | 'expense' | 'transfer';

export type Transaction = {
  id: number;
  kind: TxKind;
  amount: number;
  account_id: number;
  to_account_id: number | null;
  category_id: number | null;
  recurring_id: number | null;
  date: string;
  note: string;
  account_name: string;
  account_emoji: string;
  to_account_name: string | null;
  category_name: string | null;
  category_emoji: string | null;
};

export type Budget = {
  id: number;
  category_id: number;
  monthly_limit: number;
  category_name: string;
  category_emoji: string;
  spent: number;
};

export type Recurring = {
  id: number;
  title: string;
  kind: 'income' | 'expense';
  is_salary: number;
  amount: number;
  account_id: number | null;
  category_id: number | null;
  day_of_month: number;
  last_done_month: string | null;
  active: number;
  remind: number;
  notification_id: string | null;
  account_name: string | null;
  category_emoji: string | null;
};

export type Loan = {
  id: number;
  person: string;
  direction: LoanDirection;
  principal: number;
  account_id: number | null;
  date: string;
  due_date: string | null;
  note: string;
  settled: number;
  notification_id: string | null;
  paid: number;
  account_name: string | null;
};

export type LoanPayment = { id: number; loan_id: number; amount: number; account_id: number | null; date: string; note: string; account_name: string | null };

export type Goal = {
  id: number;
  name: string;
  emoji: string;
  target: number;
  deadline: string | null;
  color: string;
  saved: number;
};

export type GoalContribution = { id: number; goal_id: number; amount: number; date: string; note: string };

/* ---------- Accounts ---------- */

const BALANCE_SQL = `
  a.opening_balance
  + COALESCE((SELECT SUM(CASE WHEN t.kind = 'income' THEN t.amount ELSE -t.amount END) FROM transactions t WHERE t.account_id = a.id), 0)
  + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.kind = 'transfer' AND t.to_account_id = a.id), 0)
  + COALESCE((SELECT SUM(CASE WHEN l.direction = 'borrowed' THEN l.principal ELSE -l.principal END) FROM loans l WHERE l.account_id = a.id), 0)
  + COALESCE((SELECT SUM(CASE WHEN l.direction = 'borrowed' THEN -p.amount ELSE p.amount END)
              FROM loan_payments p JOIN loans l ON l.id = p.loan_id WHERE p.account_id = a.id), 0)
`;

export function listAccounts(db: SQLiteDatabase, includeArchived = false) {
  return db.getAllAsync<Account>(
    `SELECT a.*, (${BALANCE_SQL}) AS balance FROM accounts a
     ${includeArchived ? '' : 'WHERE a.archived = 0'}
     ORDER BY a.archived, a.id`
  );
}

export function getAccount(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Account>(`SELECT a.*, (${BALANCE_SQL}) AS balance FROM accounts a WHERE a.id = ?`, id);
}

export async function saveAccount(
  db: SQLiteDatabase,
  a: { id?: number; name: string; type: string; emoji: string; opening_balance: number; archived?: number }
) {
  if (a.id) {
    await db.runAsync(
      'UPDATE accounts SET name = ?, type = ?, emoji = ?, opening_balance = ?, archived = ? WHERE id = ?',
      a.name, a.type, a.emoji, a.opening_balance, a.archived ?? 0, a.id
    );
    return a.id;
  }
  const r = await db.runAsync(
    'INSERT INTO accounts (name, type, emoji, opening_balance, created_at) VALUES (?, ?, ?, ?, ?)',
    a.name, a.type, a.emoji, a.opening_balance, nowTimestamp()
  );
  return r.lastInsertRowId;
}

/** Deletes an account only if nothing refers to it; otherwise archives it. Returns what happened. */
export async function deleteOrArchiveAccount(db: SQLiteDatabase, id: number): Promise<'deleted' | 'archived'> {
  const used = await db.getFirstAsync<{ n: number }>(
    `SELECT (SELECT COUNT(*) FROM transactions WHERE account_id = ?1 OR to_account_id = ?1)
          + (SELECT COUNT(*) FROM loans WHERE account_id = ?1)
          + (SELECT COUNT(*) FROM loan_payments WHERE account_id = ?1) AS n`,
    id
  );
  if (used && used.n > 0) {
    await db.runAsync('UPDATE accounts SET archived = 1 WHERE id = ?', id);
    return 'archived';
  }
  await db.runAsync('DELETE FROM accounts WHERE id = ?', id);
  return 'deleted';
}

/* ---------- Categories ---------- */

export function listCategories(db: SQLiteDatabase, kind?: 'income' | 'expense') {
  return kind
    ? db.getAllAsync<Category>('SELECT * FROM categories WHERE kind = ? ORDER BY sort, id', kind)
    : db.getAllAsync<Category>('SELECT * FROM categories ORDER BY kind DESC, sort, id');
}

export async function saveCategory(db: SQLiteDatabase, c: { id?: number; name: string; emoji: string; kind: 'income' | 'expense' }) {
  if (c.id) {
    await db.runAsync('UPDATE categories SET name = ?, emoji = ?, kind = ? WHERE id = ?', c.name, c.emoji, c.kind, c.id);
    return c.id;
  }
  const r = await db.runAsync(
    'INSERT INTO categories (name, emoji, kind, sort) VALUES (?, ?, ?, (SELECT COALESCE(MAX(sort), 0) + 1 FROM categories))',
    c.name, c.emoji, c.kind
  );
  return r.lastInsertRowId;
}

export function deleteCategory(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM categories WHERE id = ?', id);
}

/* ---------- Transactions ---------- */

const TX_SELECT = `
  SELECT t.*, a.name AS account_name, a.emoji AS account_emoji, ta.name AS to_account_name,
         c.name AS category_name, c.emoji AS category_emoji
  FROM transactions t
  JOIN accounts a ON a.id = t.account_id
  LEFT JOIN accounts ta ON ta.id = t.to_account_id
  LEFT JOIN categories c ON c.id = t.category_id
`;

export function listTransactions(
  db: SQLiteDatabase,
  opts: { month?: string; accountId?: number; search?: string; limit?: number } = {}
) {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (opts.month) {
    const { start, end } = monthRange(opts.month);
    where.push('t.date BETWEEN ? AND ?');
    params.push(start, end);
  }
  if (opts.accountId) {
    where.push('(t.account_id = ? OR t.to_account_id = ?)');
    params.push(opts.accountId, opts.accountId);
  }
  if (opts.search?.trim()) {
    where.push('(t.note LIKE ? OR c.name LIKE ? OR a.name LIKE ?)');
    const q = `%${opts.search.trim()}%`;
    params.push(q, q, q);
  }
  const sql = `${TX_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY t.date DESC, t.id DESC ${opts.limit ? `LIMIT ${Math.floor(opts.limit)}` : ''}`;
  return db.getAllAsync<Transaction>(sql, params);
}

export function getTransaction(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Transaction>(`${TX_SELECT} WHERE t.id = ?`, id);
}

export type TxInput = {
  id?: number;
  kind: TxKind;
  amount: number;
  account_id: number;
  to_account_id?: number | null;
  category_id?: number | null;
  recurring_id?: number | null;
  date: string;
  note: string;
};

export async function saveTransaction(db: SQLiteDatabase, t: TxInput) {
  const toAcc = t.kind === 'transfer' ? t.to_account_id ?? null : null;
  const cat = t.kind === 'transfer' ? null : t.category_id ?? null;
  if (t.id) {
    await db.runAsync(
      `UPDATE transactions SET kind = ?, amount = ?, account_id = ?, to_account_id = ?, category_id = ?, date = ?, note = ? WHERE id = ?`,
      t.kind, t.amount, t.account_id, toAcc, cat, t.date, t.note, t.id
    );
    return t.id;
  }
  const r = await db.runAsync(
    `INSERT INTO transactions (kind, amount, account_id, to_account_id, category_id, recurring_id, date, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    t.kind, t.amount, t.account_id, toAcc, cat, t.recurring_id ?? null, t.date, t.note, nowTimestamp()
  );
  return r.lastInsertRowId;
}

export function deleteTransaction(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM transactions WHERE id = ?', id);
}

/* ---------- Summaries ---------- */

export async function monthTotals(db: SQLiteDatabase, month: string) {
  const { start, end } = monthRange(month);
  const r = await db.getFirstAsync<{ income: number | null; expense: number | null }>(
    `SELECT SUM(CASE WHEN kind = 'income' THEN amount END) AS income,
            SUM(CASE WHEN kind = 'expense' THEN amount END) AS expense
     FROM transactions WHERE date BETWEEN ? AND ?`,
    start, end
  );
  const income = r?.income ?? 0;
  const expense = r?.expense ?? 0;
  return { income, expense, net: income - expense };
}

export function spendingByCategory(db: SQLiteDatabase, month: string) {
  const { start, end } = monthRange(month);
  return db.getAllAsync<{ category_id: number | null; name: string; emoji: string; total: number }>(
    `SELECT t.category_id, COALESCE(c.name, 'Uncategorised') AS name, COALESCE(c.emoji, '❔') AS emoji, SUM(t.amount) AS total
     FROM transactions t LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.kind = 'expense' AND t.date BETWEEN ? AND ?
     GROUP BY t.category_id ORDER BY total DESC`,
    start, end
  );
}

/** Income and expense for the last `count` months, oldest first. */
export async function monthlyHistory(db: SQLiteDatabase, count = 6, now = today()) {
  const current = monthKey(now);
  const first = addMonths(current, -(count - 1));
  const rows = await db.getAllAsync<{ month: string; income: number | null; expense: number | null }>(
    `SELECT substr(date, 1, 7) AS month,
            SUM(CASE WHEN kind = 'income' THEN amount END) AS income,
            SUM(CASE WHEN kind = 'expense' THEN amount END) AS expense
     FROM transactions WHERE date >= ? GROUP BY month`,
    `${first}-01`
  );
  const byMonth = new Map(rows.map((r) => [r.month, r]));
  return Array.from({ length: count }, (_, i) => {
    const m = addMonths(first, i);
    const r = byMonth.get(m);
    return { month: m, income: r?.income ?? 0, expense: r?.expense ?? 0 };
  });
}

export async function totalBalance(db: SQLiteDatabase) {
  const accounts = await listAccounts(db);
  return accounts.reduce((s, a) => s + a.balance, 0);
}

/* ---------- Budgets ---------- */

export function listBudgets(db: SQLiteDatabase, month: string) {
  const { start, end } = monthRange(month);
  return db.getAllAsync<Budget>(
    `SELECT b.*, c.name AS category_name, c.emoji AS category_emoji,
       COALESCE((SELECT SUM(t.amount) FROM transactions t
                 WHERE t.kind = 'expense' AND t.category_id = b.category_id AND t.date BETWEEN ? AND ?), 0) AS spent
     FROM budgets b JOIN categories c ON c.id = b.category_id
     ORDER BY c.sort, c.id`,
    start, end
  );
}

export async function saveBudget(db: SQLiteDatabase, categoryId: number, limit: number) {
  await db.runAsync(
    `INSERT INTO budgets (category_id, monthly_limit) VALUES (?, ?)
     ON CONFLICT(category_id) DO UPDATE SET monthly_limit = excluded.monthly_limit`,
    categoryId, limit
  );
}

export function deleteBudget(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM budgets WHERE id = ?', id);
}

/* ---------- Salary & recurring ---------- */

export function listRecurring(db: SQLiteDatabase) {
  return db.getAllAsync<Recurring>(
    `SELECT r.*, a.name AS account_name, c.emoji AS category_emoji
     FROM recurring r LEFT JOIN accounts a ON a.id = r.account_id LEFT JOIN categories c ON c.id = r.category_id
     ORDER BY r.active DESC, r.is_salary DESC, r.day_of_month`
  );
}

export function getRecurring(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Recurring>(
    `SELECT r.*, a.name AS account_name, c.emoji AS category_emoji
     FROM recurring r LEFT JOIN accounts a ON a.id = r.account_id LEFT JOIN categories c ON c.id = r.category_id WHERE r.id = ?`,
    id
  );
}

export type RecurringInput = {
  id?: number;
  title: string;
  kind: 'income' | 'expense';
  is_salary: number;
  amount: number;
  account_id: number | null;
  category_id: number | null;
  day_of_month: number;
  active: number;
  remind: number;
};

export async function saveRecurring(db: SQLiteDatabase, r: RecurringInput) {
  if (r.id) {
    await db.runAsync(
      `UPDATE recurring SET title = ?, kind = ?, is_salary = ?, amount = ?, account_id = ?, category_id = ?,
       day_of_month = ?, active = ?, remind = ? WHERE id = ?`,
      r.title, r.kind, r.is_salary, r.amount, r.account_id, r.category_id, r.day_of_month, r.active, r.remind, r.id
    );
    return r.id;
  }
  const res = await db.runAsync(
    `INSERT INTO recurring (title, kind, is_salary, amount, account_id, category_id, day_of_month, active, remind, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    r.title, r.kind, r.is_salary, r.amount, r.account_id, r.category_id, r.day_of_month, r.active, r.remind, nowTimestamp()
  );
  return res.lastInsertRowId;
}

export function setRecurringNotification(db: SQLiteDatabase, id: number, notificationId: string | null) {
  return db.runAsync('UPDATE recurring SET notification_id = ? WHERE id = ?', notificationId, id);
}

export function deleteRecurring(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM recurring WHERE id = ?', id);
}

/** Records this month's salary/bill as a real transaction and marks the month as done. */
export async function markRecurringDone(
  db: SQLiteDatabase,
  r: Recurring,
  opts: { amount: number; accountId: number; date: string }
) {
  const month = monthKey(opts.date);
  let recorded = false;
  await db.withTransactionAsync(async () => {
    // Already recorded for this month (e.g. a double tap): don't add it twice.
    const cur = await db.getFirstAsync<{ last_done_month: string | null }>('SELECT last_done_month FROM recurring WHERE id = ?', r.id);
    if (cur?.last_done_month === month) return;
    await saveTransaction(db, {
      kind: r.kind,
      amount: opts.amount,
      account_id: opts.accountId,
      category_id: r.category_id,
      recurring_id: r.id,
      date: opts.date,
      note: r.title,
    });
    await db.runAsync('UPDATE recurring SET last_done_month = ? WHERE id = ?', month, r.id);
    recorded = true;
  });
  return recorded;
}

export function skipRecurringThisMonth(db: SQLiteDatabase, id: number, month: string) {
  return db.runAsync('UPDATE recurring SET last_done_month = ? WHERE id = ?', month, id);
}

/* ---------- Loans ---------- */

const LOAN_SELECT = `
  SELECT l.*, a.name AS account_name,
    COALESCE((SELECT SUM(p.amount) FROM loan_payments p WHERE p.loan_id = l.id), 0) AS paid
  FROM loans l LEFT JOIN accounts a ON a.id = l.account_id
`;

export function listLoans(db: SQLiteDatabase) {
  return db.getAllAsync<Loan>(`${LOAN_SELECT} ORDER BY l.settled, COALESCE(l.due_date, '9999'), l.date DESC`);
}

export function getLoan(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Loan>(`${LOAN_SELECT} WHERE l.id = ?`, id);
}

export function listLoanPayments(db: SQLiteDatabase, loanId: number) {
  return db.getAllAsync<LoanPayment>(
    `SELECT p.*, a.name AS account_name FROM loan_payments p LEFT JOIN accounts a ON a.id = p.account_id
     WHERE p.loan_id = ? ORDER BY p.date DESC, p.id DESC`,
    loanId
  );
}

export type LoanInput = {
  id?: number;
  person: string;
  direction: LoanDirection;
  principal: number;
  account_id: number | null;
  date: string;
  due_date: string | null;
  note: string;
};

export async function saveLoan(db: SQLiteDatabase, l: LoanInput) {
  if (l.id) {
    await db.runAsync(
      'UPDATE loans SET person = ?, direction = ?, principal = ?, account_id = ?, date = ?, due_date = ?, note = ? WHERE id = ?',
      l.person, l.direction, l.principal, l.account_id, l.date, l.due_date, l.note, l.id
    );
    await refreshLoanSettled(db, l.id);
    return l.id;
  }
  const r = await db.runAsync(
    `INSERT INTO loans (person, direction, principal, account_id, date, due_date, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    l.person, l.direction, l.principal, l.account_id, l.date, l.due_date, l.note, nowTimestamp()
  );
  return r.lastInsertRowId;
}

export function setLoanNotification(db: SQLiteDatabase, id: number, notificationId: string | null) {
  return db.runAsync('UPDATE loans SET notification_id = ? WHERE id = ?', notificationId, id);
}

async function refreshLoanSettled(db: SQLiteDatabase, loanId: number) {
  await db.runAsync(
    `UPDATE loans SET settled = CASE WHEN principal <= COALESCE((SELECT SUM(amount) FROM loan_payments WHERE loan_id = loans.id), 0) THEN 1 ELSE 0 END
     WHERE id = ?`,
    loanId
  );
}

export async function addLoanPayment(
  db: SQLiteDatabase,
  p: { loan_id: number; amount: number; account_id: number | null; date: string; note: string }
) {
  await db.runAsync(
    'INSERT INTO loan_payments (loan_id, amount, account_id, date, note) VALUES (?, ?, ?, ?, ?)',
    p.loan_id, p.amount, p.account_id, p.date, p.note
  );
  await refreshLoanSettled(db, p.loan_id);
}

export async function deleteLoanPayment(db: SQLiteDatabase, id: number, loanId: number) {
  await db.runAsync('DELETE FROM loan_payments WHERE id = ?', id);
  await refreshLoanSettled(db, loanId);
}

export function deleteLoan(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM loans WHERE id = ?', id);
}

/* ---------- Goals ---------- */

const GOAL_SELECT = `SELECT g.*, COALESCE((SELECT SUM(amount) FROM goal_contributions c WHERE c.goal_id = g.id), 0) AS saved FROM goals g`;

export function listGoals(db: SQLiteDatabase) {
  return db.getAllAsync<Goal>(`${GOAL_SELECT} ORDER BY g.id`);
}

export function getGoal(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Goal>(`${GOAL_SELECT} WHERE g.id = ?`, id);
}

export function listContributions(db: SQLiteDatabase, goalId: number) {
  return db.getAllAsync<GoalContribution>('SELECT * FROM goal_contributions WHERE goal_id = ? ORDER BY date DESC, id DESC', goalId);
}

export async function saveGoal(
  db: SQLiteDatabase,
  g: { id?: number; name: string; emoji: string; target: number; deadline: string | null; color: string }
) {
  if (g.id) {
    await db.runAsync(
      'UPDATE goals SET name = ?, emoji = ?, target = ?, deadline = ?, color = ? WHERE id = ?',
      g.name, g.emoji, g.target, g.deadline, g.color, g.id
    );
    return g.id;
  }
  const r = await db.runAsync(
    'INSERT INTO goals (name, emoji, target, deadline, color, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    g.name, g.emoji, g.target, g.deadline, g.color, nowTimestamp()
  );
  return r.lastInsertRowId;
}

export function addContribution(db: SQLiteDatabase, c: { goal_id: number; amount: number; date: string; note: string }) {
  return db.runAsync('INSERT INTO goal_contributions (goal_id, amount, date, note) VALUES (?, ?, ?, ?)', c.goal_id, c.amount, c.date, c.note);
}

export function deleteContribution(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM goal_contributions WHERE id = ?', id);
}

export function deleteGoal(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM goals WHERE id = ?', id);
}
