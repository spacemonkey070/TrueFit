import Storage from 'expo-sqlite/kv-store';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import type { ExerciseInfo } from './exercises';
import { liftKey, type Draft, type Workout } from './workouts';

const KEY = 'truefit.workouts.v1';
const CUSTOM_KEY = 'truefit.customExercises.v1';
const DRAFT_KEY = 'truefit.draft.v1';

type Store = {
  /** Newest first. */
  workouts: Workout[];
  addWorkout: (w: Workout) => void;
  deleteWorkout: (id: string) => void;
  /** The user's own exercises, with the muscles they chose. */
  customExercises: ExerciseInfo[];
  /** Adds the exercise, or replaces the one with the same name. */
  saveCustomExercise: (e: ExerciseInfo) => void;
};

const WorkoutsContext = createContext<Store | null>(null);

function load<T>(key: string): T[] {
  const raw = Storage.getItemSync(key);
  return raw ? JSON.parse(raw) : [];
}

export function loadDraft(): Draft | null {
  const raw = Storage.getItemSync(DRAFT_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function saveDraft(draft: Draft | null) {
  Storage.setItemSync(DRAFT_KEY, JSON.stringify(draft));
}

export function WorkoutsProvider({ children }: { children: ReactNode }) {
  const [workouts, setWorkouts] = useState(() => load<Workout>(KEY));
  const [customExercises, setCustomExercises] = useState(() => load<ExerciseInfo>(CUSTOM_KEY));

  useEffect(() => {
    Storage.setItemSync(KEY, JSON.stringify(workouts));
  }, [workouts]);

  useEffect(() => {
    Storage.setItemSync(CUSTOM_KEY, JSON.stringify(customExercises));
  }, [customExercises]);

  const store: Store = {
    workouts,
    addWorkout: (w) =>
      setWorkouts((prev) => [w, ...prev].sort((a, b) => b.date.localeCompare(a.date))),
    deleteWorkout: (id) => setWorkouts((prev) => prev.filter((w) => w.id !== id)),
    customExercises,
    saveCustomExercise: (e) =>
      setCustomExercises((prev) => [e, ...prev.filter((p) => liftKey(p.name) !== liftKey(e.name))]),
  };

  return <WorkoutsContext.Provider value={store}>{children}</WorkoutsContext.Provider>;
}

export function useWorkouts() {
  const store = useContext(WorkoutsContext);
  if (!store) throw new Error('useWorkouts must be used inside WorkoutsProvider');
  return store;
}
