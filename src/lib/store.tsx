import Storage from 'expo-sqlite/kv-store';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import type { Workout } from './workouts';

const KEY = 'truefit.workouts.v1';

type Store = {
  /** Newest first. */
  workouts: Workout[];
  addWorkout: (w: Workout) => void;
  deleteWorkout: (id: string) => void;
};

const WorkoutsContext = createContext<Store | null>(null);

function load(): Workout[] {
  const raw = Storage.getItemSync(KEY);
  return raw ? JSON.parse(raw) : [];
}

export function WorkoutsProvider({ children }: { children: ReactNode }) {
  const [workouts, setWorkouts] = useState(load);

  useEffect(() => {
    Storage.setItemSync(KEY, JSON.stringify(workouts));
  }, [workouts]);

  const store: Store = {
    workouts,
    addWorkout: (w) =>
      setWorkouts((prev) => [w, ...prev].sort((a, b) => b.date.localeCompare(a.date))),
    deleteWorkout: (id) => setWorkouts((prev) => prev.filter((w) => w.id !== id)),
  };

  return <WorkoutsContext.Provider value={store}>{children}</WorkoutsContext.Provider>;
}

export function useWorkouts() {
  const store = useContext(WorkoutsContext);
  if (!store) throw new Error('useWorkouts must be used inside WorkoutsProvider');
  return store;
}
