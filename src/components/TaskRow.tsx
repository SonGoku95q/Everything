import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { useTheme } from '@/theme/ThemeProvider';
import { setTaskStatus, type Task } from '@/db/tasks';
import { formatTime, relativeDay, today } from '@/lib/dates';
import { syncTaskReminder } from '@/lib/reminders';
import { bumpData, useApp } from '@/lib/store';
import { Row, Txt, tap } from './ui';

export const PRIORITIES = [
  { key: 0, label: 'Low', color: '#7FA07A' },
  { key: 1, label: 'Normal', color: '#D9A441' },
  { key: 2, label: 'High', color: '#C9736F' },
];

export function TaskRow({ task, showWorkspace = true }: { task: Task; showWorkspace?: boolean }) {
  const { c } = useTheme();
  const db = useSQLiteContext();
  const remindersOn = useApp((s) => s.settings.taskReminders);
  const done = task.status === 'done';
  const overdue = !done && task.due_date != null && task.due_date < today();

  const toggle = async () => {
    tap();
    await setTaskStatus(db, task.id, done ? 'todo' : 'done');
    await syncTaskReminder(db, task.id, remindersOn);
    bumpData();
  };

  const meta: string[] = [];
  if (showWorkspace) meta.push(`${task.workspace_emoji} ${task.project_name ?? task.workspace_name}`);
  else if (task.project_name) meta.push(task.project_name);
  if (task.due_date) meta.push(relativeDay(task.due_date) + (task.due_time ? ` · ${formatTime(task.due_time)}` : ''));
  if (task.sub_total > 0) meta.push(`☑ ${task.sub_done}/${task.sub_total}`);

  return (
    <Row gap={12} style={{ paddingVertical: 8 }}>
      <Pressable
        onPress={toggle}
        hitSlop={10}
        role="checkbox"
        aria-checked={done}
        aria-label={`Mark ${task.title} ${done ? 'not done' : 'done'}`}
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          borderWidth: 2,
          borderColor: done ? c.income : PRIORITIES[task.priority]?.color ?? c.border,
          backgroundColor: done ? c.income : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {done && <Ionicons name="checkmark" size={16} color={c.card} />}
      </Pressable>
      <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/tasks/task-form', params: { id: String(task.id) } })}>
        <Txt
          v="bodyStrong"
          numberOfLines={2}
          color={done ? c.muted : c.text}
          style={done ? { textDecorationLine: 'line-through' } : undefined}
        >
          {task.title}
        </Txt>
        {meta.length > 0 && (
          <Txt v="small" numberOfLines={1} color={overdue ? c.expense : c.textSoft}>
            {meta.join('  ·  ')}
          </Txt>
        )}
      </Pressable>
      {task.status === 'doing' && (
        <View style={{ backgroundColor: c.warnSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 }}>
          <Txt v="tiny" color={c.warn}>
            DOING
          </Txt>
        </View>
      )}
    </Row>
  );
}
