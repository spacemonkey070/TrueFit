import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { parseTime } from './date';
import type { ScheduledTask } from './types';

const CHANNEL_ID = 'tasks';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Workout & task reminders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

/** Cancels a task's existing reminders and schedules fresh weekly ones. Returns the new ids. */
export async function scheduleTaskReminders(task: ScheduledTask): Promise<string[]> {
  await cancelTaskReminders(task);
  if (!task.notify || task.days.length === 0) return [];
  if (!(await ensureNotificationPermission())) return [];

  const { hour, minute } = parseTime(task.time);
  const lead = Math.max(0, task.reminderMinutesBefore);
  const ids: string[] = [];

  for (const day of task.days) {
    // Shift by the lead time, wrapping into the previous day if needed.
    let total = day * 1440 + hour * 60 + minute - lead;
    total = ((total % 10080) + 10080) % 10080;
    const weekday = Math.floor(total / 1440);
    const mins = total % 1440;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: task.title,
        body:
          lead > 0
            ? `Starts in ${lead} min. Scan your token when you're done.`
            : "It's time! Scan your token when you're done.",
        data: { taskId: task.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        channelId: CHANNEL_ID,
        weekday: weekday + 1, // expo: 1 = Sunday
        hour: Math.floor(mins / 60),
        minute: mins % 60,
      },
    });
    ids.push(id);
  }
  return ids;
}

export async function cancelTaskReminders(task: Pick<ScheduledTask, 'notificationIds'>) {
  await Promise.all(
    task.notificationIds.map((id) =>
      Notifications.cancelScheduledNotificationAsync(id).catch(() => {}),
    ),
  );
}
