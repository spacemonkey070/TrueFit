// The new expo-calendar API is stubbed in Expo Go; the legacy module works in Expo Go and dev builds.
import * as Calendar from 'expo-calendar/legacy';

import type { Task } from '@/lib/store';

// shortcut: writes to the device calendar, which Google Calendar syncs when the user's Google
// account is on the phone (default on Android, Settings > Calendar > Accounts on iOS).
// Upgrade to the Google Calendar REST API with OAuth if syncing must work without that.
export async function writableCalendars() {
  const { granted } = await Calendar.requestCalendarPermissionsAsync();
  if (!granted) throw new Error('Calendar permission denied');
  const all = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  return all
    .filter((c) => c.allowsModifications)
    .sort((a, b) => Number(isGoogle(b)) - Number(isGoogle(a)));
}

export const isGoogle = (c: Calendar.Calendar) =>
  /google/i.test(`${c.source?.type} ${c.source?.name} ${c.ownerAccount ?? ''}`) || /@gmail\.com$/i.test(c.source?.name ?? '');

/** Deletes previously synced events, then creates one weekly recurring event per task. Returns new event ids. */
export async function syncTasksToCalendar(calendarId: string, tasks: Task[], previousIds: string[]) {
  for (const id of previousIds) await Calendar.deleteEventAsync(id, { futureEvents: true }).catch(() => {});
  const ids: string[] = [];
  const now = new Date();
  for (const task of tasks) {
    if (!task.days.length) continue;
    const [h, m] = task.time.split(':').map(Number);
    // Start on the next matching day so the first occurrence is a real one.
    const offset = Math.min(...task.days.map((d) => (d - now.getDay() + 7) % 7));
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, h, m);
    ids.push(
      await Calendar.createEventAsync(calendarId, {
        title: task.title,
        startDate: start,
        endDate: new Date(start.getTime() + 60 * 60 * 1000),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        recurrenceRule: {
          frequency: Calendar.Frequency.WEEKLY,
          daysOfTheWeek: task.days.map((d) => ({ dayOfTheWeek: d + 1 })), // 1 = Sunday
        },
      }),
    );
  }
  return ids;
}
