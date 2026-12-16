export type LiftSet = { weight: number; reps: number };
export type Exercise = { name: string; sets: LiftSet[] };
/** 'max' is a Max Day. They can't be added any more, but saved ones are kept. */
export type WorkoutKind = 'workout' | 'max';
export type Workout = { id: string; name?: string; date: string; kind: WorkoutKind; exercises: Exercise[] };

/** A workout being entered. Numbers stay as typed until it is saved. */
export type DraftSet = { weight: string; reps: string };
export type DraftExercise = { key: number; name: string; sets: DraftSet[] };
export type Draft = { name: string; exercises: DraftExercise[] };

/** A lift's best estimated 1-rep max, and the set it comes from. */
export type MaxRecord = { name: string; estimated: number; from: LiftSet };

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
  // Oldest first, so the first-used spelling wins.
  const ordered = [...workouts].sort((a, b) => a.date.localeCompare(b.date));

  for (const w of ordered) {
    for (const ex of w.exercises) {
      const key = liftKey(ex.name);
      for (const s of ex.sets) {
        const rec = records.get(key);
        const estimated = estimate1RM(s);
        if (!rec || estimated > rec.estimated) {
          records.set(key, { name: rec?.name ?? ex.name.trim(), estimated, from: s });
        }
      }
    }
  }
  return [...records.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Lifts in `workout` that beat everything in `previous`. */
export function findPRs(previous: Workout[], workout: Workout) {
  const before = new Map(computeMaxes(previous).map((r) => [liftKey(r.name), r]));
  return computeMaxes([workout])
    .filter((r) => r.estimated > (before.get(liftKey(r.name))?.estimated ?? Infinity))
    .map((r) => `${r.name}: ${r.estimated} lb ${r.from.reps === 1 ? '1 rep max' : 'estimated 1 rep max'}`);
}

export type RepMax = {
  /** Heaviest weight lifted for at least this many reps. */
  best?: { weight: number; date: string };
  /** What the lifter could probably do, going by their best set of any length. */
  estimated: number;
};

/** The most someone has lifted for `reps` reps, over every exercise that `isLift` accepts. */
export function repMax(workouts: Workout[], isLift: (name: string) => boolean, reps: number): RepMax {
  const max: RepMax = { estimated: 0 };
  for (const w of workouts) {
    for (const s of w.exercises.filter((e) => isLift(e.name)).flatMap((e) => e.sets)) {
      if (s.reps >= reps && s.weight > (max.best?.weight ?? 0)) max.best = { weight: s.weight, date: w.date };
      // Epley in reverse: from a 1-rep max back to `reps` reps.
      const estimated = Math.round(estimate1RM(s) / (reps === 1 ? 1 : 1 + reps / 30));
      max.estimated = Math.max(max.estimated, estimated);
    }
  }
  return max;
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

/** The latest regular workouts to repeat, one per name (or per exercise list if unnamed). Expects newest first. */
export function recentRoutines(workouts: Workout[]) {
  const seen = new Set<string>();
  return workouts
    .filter((w) => {
      const key = liftKey(w.name ?? w.exercises.map((e) => e.name).join());
      if (w.kind === 'max' || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 5);
}

/** A new draft with the same name, exercises and sets as an earlier workout. */
export const draftFrom = (w: Workout): Draft => ({
  name: w.name ?? '',
  exercises: w.exercises.map((e, i) => ({
    key: i + 1,
    name: e.name,
    sets: e.sets.map((s) => ({ weight: String(s.weight), reps: String(s.reps) })),
  })),
});

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
