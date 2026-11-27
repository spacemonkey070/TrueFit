import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { newId } from './id';
import { convertWeight } from './units';
import type {
  Completion,
  DateKey,
  FoodEntry,
  NfcToken,
  Profile,
  ScheduledTask,
  WeightEntry,
  WorkoutSession,
  WorkoutTemplate,
} from './types';

interface State {
  profile: Profile;
  tokens: NfcToken[];
  tasks: ScheduledTask[];
  /** completions[date][taskId] */
  completions: Record<DateKey, Record<string, Completion>>;
  workouts: WorkoutTemplate[];
  sessions: WorkoutSession[];
  weights: WeightEntry[];
  foods: FoodEntry[];
  /** Calendar event ids of deleted tasks, removed from Google on the next sync. */
  pendingCalendarDeletes: string[];
}

interface Actions {
  updateProfile: (patch: Partial<Profile>) => void;

  addToken: (token: NfcToken) => void;
  renameToken: (id: string, label: string) => void;
  removeToken: (id: string) => void;

  upsertTask: (task: ScheduledTask) => void;
  patchTask: (id: string, patch: Partial<ScheduledTask>) => void;
  removeTask: (id: string) => void;
  completeTask: (date: DateKey, taskId: string, tokenId: string | null) => void;
  uncompleteTask: (date: DateKey, taskId: string) => void;
  clearPendingCalendarDeletes: (ids: string[]) => void;

  upsertWorkout: (w: WorkoutTemplate) => void;
  removeWorkout: (id: string) => void;

  upsertSession: (s: WorkoutSession) => void;
  removeSession: (id: string) => void;

  logWeight: (date: DateKey, weight: number) => void;
  removeWeight: (date: DateKey) => void;

  addFood: (f: Omit<FoodEntry, 'id' | 'createdAt'>) => void;
  removeFood: (id: string) => void;
}

const defaultProfile: Profile = {
  name: '',
  units: 'imperial',
  heightCm: null,
  calorieGoal: 2200,
  allowManualCheckoff: false,
};

export const useStore = create<State & Actions>()(
  persist(
    (set) => ({
      profile: defaultProfile,
      tokens: [],
      tasks: [],
      completions: {},
      workouts: [],
      sessions: [],
      weights: [],
      foods: [],
      pendingCalendarDeletes: [],

      updateProfile: (patch) =>
        set((s) => {
          const profile = { ...s.profile, ...patch };
          const from = s.profile.units;
          const to = profile.units;
          if (from === to) return { profile };
          // Switching lb <-> kg converts every stored weight so the numbers stay true.
          const conv = (v: number) => convertWeight(v, from, to);
          return {
            profile,
            weights: s.weights.map((w) => ({ ...w, weight: conv(w.weight) })),
            sessions: s.sessions.map((session) => ({
              ...session,
              exercises: session.exercises.map((ex) => ({
                ...ex,
                sets: ex.sets.map((set) => ({ ...set, weight: conv(set.weight) })),
              })),
            })),
          };
        }),

      addToken: (token) =>
        set((s) => ({ tokens: [...s.tokens.filter((t) => t.id !== token.id), token] })),
      renameToken: (id, label) =>
        set((s) => ({ tokens: s.tokens.map((t) => (t.id === id ? { ...t, label } : t)) })),
      removeToken: (id) =>
        set((s) => ({
          tokens: s.tokens.filter((t) => t.id !== id),
          tasks: s.tasks.map((t) => (t.nfcTokenId === id ? { ...t, nfcTokenId: null } : t)),
        })),

      upsertTask: (task) =>
        set((s) => {
          const exists = s.tasks.some((t) => t.id === task.id);
          return {
            tasks: exists ? s.tasks.map((t) => (t.id === task.id ? task : t)) : [...s.tasks, task],
          };
        }),
      patchTask: (id, patch) =>
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
      removeTask: (id) =>
        set((s) => {
          const task = s.tasks.find((t) => t.id === id);
          return {
            tasks: s.tasks.filter((t) => t.id !== id),
            pendingCalendarDeletes: task?.calendarEventId
              ? [...s.pendingCalendarDeletes, task.calendarEventId]
              : s.pendingCalendarDeletes,
          };
        }),
      completeTask: (date, taskId, tokenId) =>
        set((s) => ({
          completions: {
            ...s.completions,
            [date]: {
              ...s.completions[date],
              [taskId]: { at: new Date().toISOString(), tokenId },
            },
          },
        })),
      uncompleteTask: (date, taskId) =>
        set((s) => {
          const day = { ...s.completions[date] };
          delete day[taskId];
          return { completions: { ...s.completions, [date]: day } };
        }),
      clearPendingCalendarDeletes: (ids) =>
        set((s) => ({
          pendingCalendarDeletes: s.pendingCalendarDeletes.filter((id) => !ids.includes(id)),
        })),

      upsertWorkout: (w) =>
        set((s) => {
          const exists = s.workouts.some((x) => x.id === w.id);
          return {
            workouts: exists ? s.workouts.map((x) => (x.id === w.id ? w : x)) : [...s.workouts, w],
          };
        }),
      removeWorkout: (id) =>
        set((s) => ({
          workouts: s.workouts.filter((w) => w.id !== id),
          tasks: s.tasks.map((t) => (t.workoutId === id ? { ...t, workoutId: null } : t)),
        })),

      upsertSession: (session) =>
        set((s) => {
          const exists = s.sessions.some((x) => x.id === session.id);
          return {
            sessions: exists
              ? s.sessions.map((x) => (x.id === session.id ? session : x))
              : [...s.sessions, session],
          };
        }),
      removeSession: (id) => set((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) })),

      logWeight: (date, weight) =>
        set((s) => ({
          weights: [...s.weights.filter((w) => w.date !== date), { date, weight }].sort((a, b) =>
            a.date.localeCompare(b.date),
          ),
        })),
      removeWeight: (date) => set((s) => ({ weights: s.weights.filter((w) => w.date !== date) })),

      addFood: (f) =>
        set((s) => ({
          foods: [...s.foods, { ...f, id: newId(), createdAt: new Date().toISOString() }],
        })),
      removeFood: (id) => set((s) => ({ foods: s.foods.filter((f) => f.id !== id) })),
    }),
    {
      name: 'truefit-store',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

/** Tasks scheduled on a given weekday, ordered by time. */
export function tasksForWeekday(tasks: ScheduledTask[], weekday: number): ScheduledTask[] {
  return tasks.filter((t) => t.days.includes(weekday as never)).sort((a, b) => a.time.localeCompare(b.time));
}
