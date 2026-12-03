import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
// Imported by name, not as `Notifications.AndroidImportance`: eslint-plugin-import's
// `import/namespace` can't see it (it skips the compiled file that defines it, whose
// exports all follow a doc comment on the same line). TypeScript checks this import.
import { AndroidImportance } from 'expo-notifications';
import { fromISODate } from './dates';

const supported = Platform.OS !== 'web';
const CHANNEL = 'reminders';
let ready = false;

export function configureNotifications() {
  if (!supported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Asks for permission once and creates the Android channel. Returns false if not allowed. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (!supported) return false;
  try {
    if (!ready && Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Reminders',
        importance: AndroidImportance.HIGH,
        lightColor: '#C8775A',
      });
    }
    ready = true;
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

export async function cancelReminder(id: string | null | undefined) {
  if (!supported || !id) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // already fired or gone
  }
}

/** One-off reminder at a local date + 'HH:MM'. Returns null when in the past or not allowed. */
export async function scheduleAt(title: string, body: string, date: string, time: string): Promise<string | null> {
  if (!supported) return null;
  const when = fromISODate(date);
  const [h, m] = time.split(':').map(Number);
  when.setHours(h || 0, m || 0, 0, 0);
  if (when.getTime() <= Date.now() + 5_000) return null;
  if (!(await ensureNotificationPermission())) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL },
    });
  } catch {
    return null;
  }
}

/** Repeats every month on `day` (capped at 28 so it fires in every month) at 9:00. */
export async function scheduleMonthly(title: string, body: string, day: number): Promise<string | null> {
  if (!supported) return null;
  if (!(await ensureNotificationPermission())) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
        day: Math.min(Math.max(day, 1), 28),
        hour: 9,
        minute: 0,
        channelId: CHANNEL,
      },
    });
  } catch {
    return null;
  }
}

export async function cancelAllReminders() {
  if (!supported) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // nothing to cancel
  }
}
