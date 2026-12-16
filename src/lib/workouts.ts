export type LiftSet = { weight: number; reps: number };
export type Exercise = { name: string; sets: LiftSet[] };
export type WorkoutKind = 'workout' | 'max';
export type Workout = { id: string; name?: string; date: string; kind: WorkoutKind; exercises: Exercise[] };

export type MaxEntry = { weight: number; date: string };
export type MaxRecord = {
  name: string;
  /** Heaviest single tested on a Max Day. */
  tested?: MaxEntry;
  /** Best estimated 1-rep max from regular workouts. */
  estimated?: MaxEntry & { from: LiftSet };
  /** Every Max Day result for this lift, oldest first. */
  history: MaxEntry[];
};

/** Epley formula. A 1-rep set is its own max. */
export function estimate1RM({ weight, reps }: LiftSet) {
  return reps <= 1 ? weight : Math.round(weight * (1 + reps / 30));
}

export const liftKey = (name: string) => name.trim().toLowerCase();

export function formatSets(sets: LiftSet[], kind: WorkoutKind) {
  return sets.map((s) => (kind === 'max' ? `${s.weight}` : `${s.weight}×${s.reps}`)).join(', ');
}

export function computeMaxes(workouts: Workout[]): MaxRecord[] {
  const records = new Map<string, MaxRecord>();
  // Oldest first, so history comes out in order and the first-used spelling wins.
  const ordered = [...workouts].sort((a, b) => a.date.localeCompare(b.date));

  for (const w of ordered) {
    for (const ex of w.exercises) {
      if (ex.sets.length === 0) continue;
      const key = liftKey(ex.name);
      const rec = records.get(key) ?? { name: ex.name.trim(), history: [] };
      records.set(key, rec);

      if (w.kind === 'max') {
        const top = Math.max(...ex.sets.map((s) => s.weight));
        rec.history.push({ weight: top, date: w.date });
        if (!rec.tested || top > rec.tested.weight) rec.tested = { weight: top, date: w.date };
      } else {
        for (const s of ex.sets) {
          const est = estimate1RM(s);
          if (!rec.estimated || est > rec.estimated.weight) {
            rec.estimated = { weight: est, date: w.date, from: s };
          }
        }
      }
    }
  }
  return [...records.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Lifts in `workout` that beat everything in `previous`. */
export function findPRs(previous: Workout[], workout: Workout) {
  const before = new Map(computeMaxes(previous).map((r) => [liftKey(r.name), r]));
  const after = computeMaxes([...previous, workout]);
  const names = new Set(workout.exercises.map((e) => liftKey(e.name)));
  const prs: string[] = [];

  for (const rec of after) {
    const key = liftKey(rec.name);
    if (!names.has(key)) continue;
    const old = before.get(key);
    if (workout.kind === 'max' && rec.tested && rec.tested.weight > (old?.tested?.weight ?? 0)) {
      prs.push(`${rec.name}: ${rec.tested.weight} lb max`);
    }
    if (
      workout.kind === 'workout' &&
      old?.estimated &&
      rec.estimated &&
      rec.estimated.weight > old.estimated.weight
    ) {
      prs.push(`${rec.name}: ${rec.estimated.weight} lb estimated 1RM`);
    }
  }
  return prs;
}

/** The most recent time this lift was done, for a "last time" hint. */
export function lastTime(workouts: Workout[], name: string) {
  const key = liftKey(name);
  if (!key) return undefined;
  for (const w of workouts) {
    const ex = w.exercises.find((e) => liftKey(e.name) === key);
    if (ex) return { workout: w, exercise: ex };
  }
  return undefined;
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
