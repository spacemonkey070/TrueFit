import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Task } from '@/lib/store';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Replaces all scheduled reminders with one weekly reminder per task per day. */
export async function rescheduleReminders(tasks: Task[]) {
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return false;
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const task of tasks) {
    const [hour, minute] = task.time.split(':').map(Number);
    for (const day of task.days)
      await Notifications.scheduleNotificationAsync({
        content: { title: task.title, body: task.workoutId ? 'Time to start your workout.' : "It's time." },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: day + 1, // expo: 1 = Sunday
          hour,
          minute,
          channelId: 'reminders',
        },
      });
  }
  return true;
}
