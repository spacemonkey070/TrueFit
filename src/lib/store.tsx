import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import type { Units } from '@/lib/units';

export type Task = {
  id: string;
  title: string;
  days: number[]; // 0 = Sunday … 6 = Saturday
  time: string; // "HH:MM", 24h
  workoutId?: string;
};
export type Workout = { id: string; name: string; exercises: string[] };
export type SetEntry = { exercise: string; weightKg: number; reps: number };
export type Session = { id: string; workoutId: string; date: string; sets: SetEntry[] };
export type Food = { id: string; date: string; name: string; calories: number };

export type AppState = {
  units: Units;
  weightKg?: number;
  heightCm?: number;
  calorieGoal: number;
  apiKey: string;
  calendarId?: string;
  calendarEventIds: string[];
  tasks: Task[];
  workouts: Workout[];
  sessions: Session[];
  foods: Food[];
  done: string[]; // `${taskId}:${dateKey}` for completed tasks
};

const initial: AppState = {
  units: 'lb',
  calorieGoal: 2200,
  apiKey: '',
  calendarEventIds: [],
  tasks: [],
  workouts: [],
  sessions: [],
  foods: [],
  done: [],
};

const KEY = 'truefit-state-v1';

type Store = { state: AppState; update: (fn: (s: AppState) => AppState) => void; ready: boolean };
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setState({ ...initial, ...JSON.parse(raw) }))
      .catch((e) => console.warn('Failed to load saved data', e))
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  useEffect(() => {
    // Never write before the first load finishes, or we would overwrite saved data with defaults.
    if (loaded.current) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch((e) => console.warn('Save failed', e));
  }, [state]);

  return <Ctx.Provider value={{ state, update: setState, ready }}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Local-time YYYY-MM-DD. */
export function dateKey(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** The 7 dates of the week (Sunday first) containing `d`. */
export function weekDates(d = new Date()) {
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
  return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const doneKey = (taskId: string, date: Date) => `${taskId}:${dateKey(date)}`;
