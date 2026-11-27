import * as SecureStore from 'expo-secure-store';

import { addDays, parseTime } from './date';
import type { ScheduledTask } from './types';

const TOKEN_KEY = 'google-calendar-token';
const API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

export const GOOGLE_SCOPES = ['https://www.googleapis.com/auth/calendar.events'];

export const googleClientIds = {
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined,
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || undefined,
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined,
};

export const googleConfigured = Object.values(googleClientIds).some(Boolean);

interface StoredToken {
  accessToken: string;
  expiresAt: number;
}

export async function saveGoogleToken(accessToken: string, expiresInSec: number | undefined) {
  const value: StoredToken = {
    accessToken,
    expiresAt: Date.now() + (expiresInSec ?? 3600) * 1000 - 60_000,
  };
  await SecureStore.setItemAsync(TOKEN_KEY, JSON.stringify(value));
}

export async function clearGoogleToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

/** Returns a non-expired access token, or null if the user must (re)connect. */
export async function getGoogleToken(): Promise<string | null> {
  const raw = await SecureStore.getItemAsync(TOKEN_KEY);
  if (!raw) return null;
  try {
    const t = JSON.parse(raw) as StoredToken;
    return t.expiresAt > Date.now() ? t.accessToken : null;
  } catch {
    return null;
  }
}

/** First date on or after today that falls on one of the task's days. */
function firstOccurrence(task: ScheduledTask): Date {
  const today = new Date();
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, i);
    if (task.days.includes(d.getDay() as never)) return d;
  }
  return today;
}

function localDateTime(d: Date, hour: number, minute: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hour)}:${pad(minute)}:00`;
}

function eventBody(task: ScheduledTask) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { hour, minute } = parseTime(task.time);
  const start = firstOccurrence(task);
  const endMinutes = hour * 60 + minute + Math.max(5, task.durationMin);
  const end = addDays(start, Math.floor(endMinutes / 1440));
  const endMin = endMinutes % 1440;
  const days = [...task.days].sort().map((d) => BYDAY[d]).join(',');

  return {
    summary: task.title,
    description: `Scheduled in TrueFit. Scan your NFC token in the app to check it off.`,
    start: { dateTime: localDateTime(start, hour, minute), timeZone },
    end: { dateTime: localDateTime(end, Math.floor(endMin / 60), endMin % 60), timeZone },
    recurrence: [`RRULE:FREQ=WEEKLY;BYDAY=${days}`],
    reminders: { useDefault: false, overrides: [] },
    extendedProperties: { private: { truefitTaskId: task.id } },
  };
}

async function gfetch(token: string, url: string, init: RequestInit = {}) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  return res;
}

export interface SyncResult {
  created: number;
  updated: number;
  deleted: number;
  /** taskId -> new calendar event id (null = event removed) */
  eventIds: Record<string, string | null>;
  deletedEventIds: string[];
}

/**
 * Pushes every task to the user's primary Google Calendar as a weekly recurring event.
 * Tasks with no days get their event removed; deleted tasks' events are removed too.
 */
export async function syncTasksToGoogle(
  token: string,
  tasks: ScheduledTask[],
  pendingDeletes: string[],
): Promise<SyncResult> {
  const result: SyncResult = { created: 0, updated: 0, deleted: 0, eventIds: {}, deletedEventIds: [] };

  for (const eventId of pendingDeletes) {
    const res = await gfetch(token, `${API}/${encodeURIComponent(eventId)}`, { method: 'DELETE' });
    if (res.ok || res.status === 404 || res.status === 410) {
      result.deleted++;
      result.deletedEventIds.push(eventId);
    } else if (res.status === 401) {
      throw new Error('Google session expired. Reconnect Google Calendar.');
    }
  }

  for (const task of tasks) {
    if (task.days.length === 0) {
      if (task.calendarEventId) {
        await gfetch(token, `${API}/${encodeURIComponent(task.calendarEventId)}`, { method: 'DELETE' });
        result.eventIds[task.id] = null;
        result.deleted++;
      }
      continue;
    }
    const body = JSON.stringify(eventBody(task));
    let res: Response | null = null;
    if (task.calendarEventId) {
      res = await gfetch(token, `${API}/${encodeURIComponent(task.calendarEventId)}`, {
        method: 'PUT',
        body,
      });
      if (res.ok) {
        result.updated++;
        continue;
      }
      if (res.status === 401) throw new Error('Google session expired. Reconnect Google Calendar.');
      // Event was deleted on Google's side: fall through and recreate it.
    }
    res = await gfetch(token, API, { method: 'POST', body });
    if (res.status === 401) throw new Error('Google session expired. Reconnect Google Calendar.');
    if (!res.ok) throw new Error(`Google Calendar error ${res.status}: ${await res.text()}`);
    const json = (await res.json()) as { id: string };
    result.eventIds[task.id] = json.id;
    result.created++;
  }
  return result;
}
