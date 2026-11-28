import type { Session } from '@/lib/store';

export type RepMax = { reps: number; weightKg: number };
export type ExerciseRecord = { exercise: string; repMaxes: RepMax[] }; // sorted by reps ascending

/**
 * For each exercise, the heaviest weight lifted at each rep count.
 * repMaxes[0] is the max weight at the smallest rep count logged.
 */
export function exerciseRecords(sessions: Session[]): ExerciseRecord[] {
  const best = new Map<string, Map<number, number>>();
  for (const s of sessions)
    for (const set of s.sets) {
      if (!(set.reps > 0) || !(set.weightKg > 0)) continue;
      const byReps = best.get(set.exercise) ?? new Map<number, number>();
      byReps.set(set.reps, Math.max(byReps.get(set.reps) ?? 0, set.weightKg));
      best.set(set.exercise, byReps);
    }
  return [...best]
    .map(([exercise, byReps]) => ({
      exercise,
      repMaxes: [...byReps].map(([reps, weightKg]) => ({ reps, weightKg })).sort((a, b) => a.reps - b.reps),
    }))
    .sort((a, b) => a.exercise.localeCompare(b.exercise));
}
