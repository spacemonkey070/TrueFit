import type { DateKey, Weekday } from './types';

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const WEEKDAY_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateKey(d: Date = new Date()): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromDateKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

/** The 7 dates of the week (Sunday first) containing `d`. */
export function weekOf(d: Date = new Date()): Date[] {
  const start = addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -d.getDay());
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function parseTime(hhmm: string): { hour: number; minute: number } {
  const [h, m] = hhmm.split(':').map(Number);
  return { hour: h || 0, minute: m || 0 };
}

export function isValidTime(hhmm: string): boolean {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  return !!m && Number(m[1]) < 24 && Number(m[2]) < 60;
}

export function formatTime(hhmm: string): string {
  const { hour, minute } = parseTime(hhmm);
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function weekdayOf(d: Date): Weekday {
  return d.getDay() as Weekday;
}

export function shortDate(d: Date): string {
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
