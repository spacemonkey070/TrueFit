/** 0 = Sunday ... 6 = Saturday (matches Date.getDay()). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Local calendar date, "YYYY-MM-DD". */
export type DateKey = string;

export type Units = 'imperial' | 'metric';

export interface Profile {
  name: string;
  units: Units;
  /** Height in cm (converted for display when units are imperial). */
  heightCm: number | null;
  calorieGoal: number;
  /** Lets tasks be checked off without a scan, for phones with no NFC. Off by default. */
  allowManualCheckoff: boolean;
}

export interface NfcToken {
  /** Hardware UID of the tag, uppercase hex. */
  id: string;
  label: string;
  addedAt: string;
}

export type TaskKind = 'workout' | 'habit';

/** Something scheduled on set days at a set time, checked off by scanning an NFC token. */
export interface ScheduledTask {
  id: string;
  title: string;
  kind: TaskKind;
  /** For kind 'workout': the workout template to run. */
  workoutId: string | null;
  days: Weekday[];
  /** "HH:MM", 24-hour. */
  time: string;
  durationMin: number;
  /** Specific token that must be scanned. null = any registered token works. */
  nfcTokenId: string | null;
  notify: boolean;
  reminderMinutesBefore: number;
  /** Scheduled local notification ids, so they can be cancelled on edit. */
  notificationIds: string[];
  /** Google Calendar recurring event id, once synced. */
  calendarEventId: string | null;
}

export interface Completion {
  at: string;
  tokenId: string | null;
}

export interface ExerciseTemplate {
  id: string;
  name: string;
  targetSets: number;
  targetReps: number;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  exercises: ExerciseTemplate[];
}

export interface SetLog {
  weight: number;
  reps: number;
}

export interface ExerciseLog {
  name: string;
  sets: SetLog[];
}

export interface WorkoutSession {
  id: string;
  workoutId: string | null;
  workoutName: string;
  taskId: string | null;
  date: DateKey;
  startedAt: string;
  finishedAt: string | null;
  exercises: ExerciseLog[];
}

export interface WeightEntry {
  date: DateKey;
  weight: number;
}

export interface FoodEntry {
  id: string;
  date: DateKey;
  name: string;
  calories: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  source: 'manual' | 'photo';
  createdAt: string;
}
