import type { SQLiteDatabase } from 'expo-sqlite';
import { nowTimestamp } from '@/lib/dates';

export type TaskStatus = 'todo' | 'doing' | 'done';

export type Workspace = {
  id: number;
  name: string;
  emoji: string;
  color: string;
  sort: number;
  open_count: number;
  done_count: number;
  project_count: number;
};

export type Project = {
  id: number;
  workspace_id: number;
  name: string;
  emoji: string;
  note: string;
  archived: number;
  open_count: number;
  done_count: number;
};

export type Task = {
  id: number;
  workspace_id: number;
  project_id: number | null;
  title: string;
  notes: string;
  priority: number;
  status: TaskStatus;
  due_date: string | null;
  due_time: string | null;
  notification_id: string | null;
  completed_at: string | null;
  workspace_name: string;
  workspace_emoji: string;
  workspace_color: string;
  project_name: string | null;
  sub_total: number;
  sub_done: number;
};

export type Subtask = { id: number; task_id: number; title: string; done: number; sort: number };

/* ---------- Workspaces ---------- */

export function listWorkspaces(db: SQLiteDatabase) {
  return db.getAllAsync<Workspace>(
    `SELECT w.*,
       (SELECT COUNT(*) FROM tasks t WHERE t.workspace_id = w.id AND t.status != 'done') AS open_count,
       (SELECT COUNT(*) FROM tasks t WHERE t.workspace_id = w.id AND t.status = 'done') AS done_count,
       (SELECT COUNT(*) FROM projects p WHERE p.workspace_id = w.id AND p.archived = 0) AS project_count
     FROM workspaces w ORDER BY w.sort, w.id`
  );
}

export function getWorkspace(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Workspace>(
    `SELECT w.*, 0 AS open_count, 0 AS done_count, 0 AS project_count FROM workspaces w WHERE w.id = ?`,
    id
  );
}

export async function saveWorkspace(db: SQLiteDatabase, w: { id?: number; name: string; emoji: string; color: string }) {
  if (w.id) {
    await db.runAsync('UPDATE workspaces SET name = ?, emoji = ?, color = ? WHERE id = ?', w.name, w.emoji, w.color, w.id);
    return w.id;
  }
  const r = await db.runAsync(
    `INSERT INTO workspaces (name, emoji, color, sort, created_at)
     VALUES (?, ?, ?, (SELECT COALESCE(MAX(sort), 0) + 1 FROM workspaces), ?)`,
    w.name, w.emoji, w.color, nowTimestamp()
  );
  return r.lastInsertRowId;
}

/** Notification ids of open tasks that will disappear with a workspace/project, so they can be cancelled. */
export async function pendingNotificationIds(db: SQLiteDatabase, where: { workspaceId?: number; projectId?: number }) {
  const rows = where.projectId
    ? await db.getAllAsync<{ notification_id: string }>(
        'SELECT notification_id FROM tasks WHERE project_id = ? AND notification_id IS NOT NULL',
        where.projectId
      )
    : await db.getAllAsync<{ notification_id: string }>(
        'SELECT notification_id FROM tasks WHERE workspace_id = ? AND notification_id IS NOT NULL',
        where.workspaceId ?? -1
      );
  return rows.map((r) => r.notification_id);
}

export function deleteWorkspace(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM workspaces WHERE id = ?', id);
}

/* ---------- Projects ---------- */

const PROJECT_SELECT = `
  SELECT p.*,
    (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status != 'done') AS open_count,
    (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'done') AS done_count
  FROM projects p
`;

export function listProjects(db: SQLiteDatabase, workspaceId: number) {
  return db.getAllAsync<Project>(`${PROJECT_SELECT} WHERE p.workspace_id = ? ORDER BY p.archived, p.id`, workspaceId);
}

export function getProject(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Project>(`${PROJECT_SELECT} WHERE p.id = ?`, id);
}

export async function saveProject(
  db: SQLiteDatabase,
  p: { id?: number; workspace_id: number; name: string; emoji: string; note: string; archived?: number }
) {
  if (p.id) {
    await db.runAsync(
      'UPDATE projects SET name = ?, emoji = ?, note = ?, archived = ?, workspace_id = ? WHERE id = ?',
      p.name, p.emoji, p.note, p.archived ?? 0, p.workspace_id, p.id
    );
    await db.runAsync('UPDATE tasks SET workspace_id = ? WHERE project_id = ?', p.workspace_id, p.id);
    return p.id;
  }
  const r = await db.runAsync(
    'INSERT INTO projects (workspace_id, name, emoji, note, created_at) VALUES (?, ?, ?, ?, ?)',
    p.workspace_id, p.name, p.emoji, p.note, nowTimestamp()
  );
  return r.lastInsertRowId;
}

export function deleteProject(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM projects WHERE id = ?', id);
}

/* ---------- Tasks ---------- */

const TASK_SELECT = `
  SELECT t.*, w.name AS workspace_name, w.emoji AS workspace_emoji, w.color AS workspace_color, p.name AS project_name,
    (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = t.id) AS sub_total,
    (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = t.id AND s.done = 1) AS sub_done
  FROM tasks t
  JOIN workspaces w ON w.id = t.workspace_id
  LEFT JOIN projects p ON p.id = t.project_id
`;

const TASK_ORDER = `ORDER BY CASE t.status WHEN 'doing' THEN 0 WHEN 'todo' THEN 1 ELSE 2 END,
  COALESCE(t.due_date, '9999-12-31'), COALESCE(t.due_time, '99:99'), t.priority DESC, t.id DESC`;

export function listTasks(db: SQLiteDatabase, where: { workspaceId?: number; projectId?: number | 'none'; includeDone?: boolean }) {
  const cond: string[] = [];
  const params: (number | string)[] = [];
  if (where.workspaceId) {
    cond.push('t.workspace_id = ?');
    params.push(where.workspaceId);
  }
  if (where.projectId === 'none') cond.push('t.project_id IS NULL');
  else if (where.projectId) {
    cond.push('t.project_id = ?');
    params.push(where.projectId);
  }
  if (!where.includeDone) cond.push(`t.status != 'done'`);
  return db.getAllAsync<Task>(`${TASK_SELECT} ${cond.length ? 'WHERE ' + cond.join(' AND ') : ''} ${TASK_ORDER}`, params);
}

/** Open tasks due on or before `until` (overdue + today + upcoming window). */
export function listDueTasks(db: SQLiteDatabase, until: string) {
  return db.getAllAsync<Task>(
    `${TASK_SELECT} WHERE t.status != 'done' AND t.due_date IS NOT NULL AND t.due_date <= ? ${TASK_ORDER}`,
    until
  );
}

export function listDoingAndUndated(db: SQLiteDatabase) {
  return db.getAllAsync<Task>(`${TASK_SELECT} WHERE t.status != 'done' AND (t.due_date IS NULL) ${TASK_ORDER} LIMIT 50`);
}

export function listRecentlyDone(db: SQLiteDatabase, limit = 10) {
  return db.getAllAsync<Task>(`${TASK_SELECT} WHERE t.status = 'done' ORDER BY t.completed_at DESC LIMIT ?`, limit);
}

export function getTask(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Task>(`${TASK_SELECT} WHERE t.id = ?`, id);
}

export type TaskInput = {
  id?: number;
  workspace_id: number;
  project_id: number | null;
  title: string;
  notes: string;
  priority: number;
  status: TaskStatus;
  due_date: string | null;
  due_time: string | null;
};

export async function saveTask(db: SQLiteDatabase, t: TaskInput) {
  const completedAt = t.status === 'done' ? nowTimestamp() : null;
  if (t.id) {
    await db.runAsync(
      `UPDATE tasks SET workspace_id = ?, project_id = ?, title = ?, notes = ?, priority = ?, status = ?, due_date = ?, due_time = ?,
       completed_at = CASE WHEN ? = 'done' THEN COALESCE(completed_at, ?) ELSE NULL END WHERE id = ?`,
      t.workspace_id, t.project_id, t.title, t.notes, t.priority, t.status, t.due_date, t.due_time, t.status, completedAt, t.id
    );
    return t.id;
  }
  const r = await db.runAsync(
    `INSERT INTO tasks (workspace_id, project_id, title, notes, priority, status, due_date, due_time, completed_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    t.workspace_id, t.project_id, t.title, t.notes, t.priority, t.status, t.due_date, t.due_time, completedAt, nowTimestamp()
  );
  return r.lastInsertRowId;
}

export function setTaskStatus(db: SQLiteDatabase, id: number, status: TaskStatus) {
  return db.runAsync(
    `UPDATE tasks SET status = ?, completed_at = CASE WHEN ? = 'done' THEN ? ELSE NULL END WHERE id = ?`,
    status, status, nowTimestamp(), id
  );
}

export function setTaskNotification(db: SQLiteDatabase, id: number, notificationId: string | null) {
  return db.runAsync('UPDATE tasks SET notification_id = ? WHERE id = ?', notificationId, id);
}

export function deleteTask(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM tasks WHERE id = ?', id);
}

/* ---------- Subtasks ---------- */

export function listSubtasks(db: SQLiteDatabase, taskId: number) {
  return db.getAllAsync<Subtask>('SELECT * FROM subtasks WHERE task_id = ? ORDER BY sort, id', taskId);
}

/** Replaces a task's checklist with the given items (simple and safe for small lists). */
export async function replaceSubtasks(db: SQLiteDatabase, taskId: number, items: { title: string; done: number }[]) {
  await db.runAsync('DELETE FROM subtasks WHERE task_id = ?', taskId);
  for (const [i, s] of items.entries()) {
    if (!s.title.trim()) continue;
    await db.runAsync('INSERT INTO subtasks (task_id, title, done, sort) VALUES (?, ?, ?, ?)', taskId, s.title.trim(), s.done, i);
  }
}

export function toggleSubtask(db: SQLiteDatabase, id: number, done: boolean) {
  return db.runAsync('UPDATE subtasks SET done = ? WHERE id = ?', done ? 1 : 0, id);
}

/* ---------- Stats ---------- */

export async function taskStats(db: SQLiteDatabase, todayISO: string) {
  const r = await db.getFirstAsync<{ overdue: number; due_today: number; doing: number; done_today: number }>(
    `SELECT
      SUM(CASE WHEN status != 'done' AND due_date < ?1 THEN 1 ELSE 0 END) AS overdue,
      SUM(CASE WHEN status != 'done' AND due_date = ?1 THEN 1 ELSE 0 END) AS due_today,
      SUM(CASE WHEN status = 'doing' THEN 1 ELSE 0 END) AS doing,
      SUM(CASE WHEN status = 'done' AND substr(completed_at, 1, 10) = ?1 THEN 1 ELSE 0 END) AS done_today
     FROM tasks`,
    todayISO
  );
  return { overdue: r?.overdue ?? 0, dueToday: r?.due_today ?? 0, doing: r?.doing ?? 0, doneToday: r?.done_today ?? 0 };
}
