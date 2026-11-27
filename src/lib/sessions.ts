import { router } from 'expo-router';

import { toDateKey } from './date';
import { newId } from './id';
import { lastSetsFor } from './records';
import { useStore } from './store';
import type { ScheduledTask, WorkoutSession, WorkoutTemplate } from './types';

/** Opens today's unfinished session for this workout, or creates one prefilled from last time. */
export function startSession(workout: WorkoutTemplate, taskId: string | null) {
  const { sessions, upsertSession } = useStore.getState();
  const today = toDateKey();
  const open = sessions.find((s) => !s.finishedAt && s.workoutId === workout.id && s.date === today);
  if (open) {
    router.push({ pathname: '/session/[id]', params: { id: open.id } });
    return;
  }
  const session: WorkoutSession = {
    id: newId(),
    workoutId: workout.id,
    workoutName: workout.name,
    taskId,
    date: today,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    exercises: workout.exercises.map((ex) => {
      const last = lastSetsFor(sessions, ex.name);
      return {
        name: ex.name,
        sets: Array.from({ length: Math.max(1, ex.targetSets) }, (_, i) => ({
          weight: last?.[i]?.weight ?? last?.[last.length - 1]?.weight ?? 0,
          reps: ex.targetReps,
        })),
      };
    }),
  };
  upsertSession(session);
  router.push({ pathname: '/session/[id]', params: { id: session.id } });
}

export function startSessionForTask(task: ScheduledTask) {
  const workout = useStore.getState().workouts.find((w) => w.id === task.workoutId);
  if (workout) startSession(workout, task.id);
}
