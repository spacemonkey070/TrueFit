import type { WorkoutSession } from './types';

export interface RepMax {
  reps: number;
  weight: number;
  date: string;
}

export interface ExerciseRecord {
  name: string;
  /** Heaviest weight ever lifted, at the fewest reps it was done for. */
  top: RepMax | null;
  /** Best weight for each exact rep count, sorted by reps ascending. */
  byReps: RepMax[];
  /** Epley estimated one-rep max from the best set. */
  estimated1RM: number | null;
  totalSets: number;
  lastPerformed: string | null;
}

const normalize = (name: string) => name.trim().toLowerCase();

export function epley(weight: number, reps: number): number {
  return reps <= 1 ? weight : weight * (1 + reps / 30);
}

/** Builds per-exercise records from finished sessions. */
export function buildRecords(sessions: WorkoutSession[]): ExerciseRecord[] {
  const map = new Map<string, ExerciseRecord & { best: Map<number, RepMax> }>();

  for (const s of sessions) {
    if (!s.finishedAt) continue;
    for (const ex of s.exercises) {
      const key = normalize(ex.name);
      if (!key) continue;
      let rec = map.get(key);
      if (!rec) {
        rec = {
          name: ex.name.trim(),
          top: null,
          byReps: [],
          estimated1RM: null,
          totalSets: 0,
          lastPerformed: null,
          best: new Map(),
        };
        map.set(key, rec);
      }
      for (const set of ex.sets) {
        if (!(set.weight > 0) || !(set.reps > 0)) continue;
        rec.totalSets++;
        if (!rec.lastPerformed || s.date > rec.lastPerformed) rec.lastPerformed = s.date;

        const prev = rec.best.get(set.reps);
        if (!prev || set.weight > prev.weight) {
          rec.best.set(set.reps, { reps: set.reps, weight: set.weight, date: s.date });
        }
        // Heaviest weight wins; ties go to the fewer-reps set.
        if (
          !rec.top ||
          set.weight > rec.top.weight ||
          (set.weight === rec.top.weight && set.reps < rec.top.reps)
        ) {
          rec.top = { reps: set.reps, weight: set.weight, date: s.date };
        }
        const e1rm = epley(set.weight, set.reps);
        if (rec.estimated1RM === null || e1rm > rec.estimated1RM) rec.estimated1RM = e1rm;
      }
    }
  }

  return [...map.values()]
    .filter((r) => r.totalSets > 0)
    .map(({ best, ...r }) => ({
      ...r,
      byReps: [...best.values()].sort((a, b) => a.reps - b.reps),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Most recent finished sets for an exercise, used to prefill a new session. */
export function lastSetsFor(sessions: WorkoutSession[], exerciseName: string) {
  const key = normalize(exerciseName);
  const finished = sessions
    .filter((s) => s.finishedAt)
    .sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''));
  for (const s of finished) {
    const ex = s.exercises.find((e) => normalize(e.name) === key);
    if (ex && ex.sets.length) return ex.sets;
  }
  return null;
}
