import { liftKey } from './workouts';

export const MUSCLES = [
  'Chest',
  'Upper Chest',
  'Lats',
  'Upper Back',
  'Traps',
  'Lower Back',
  'Front Delts',
  'Side Delts',
  'Rear Delts',
  'Biceps',
  'Triceps',
  'Forearms',
  'Quads',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Adductors',
  'Abs',
  'Obliques',
  'Hip Flexors',
] as const;
export type Muscle = (typeof MUSCLES)[number];

export type ExerciseInfo = {
  name: string;
  primary: Muscle[];
  secondary: Muscle[];
  aliases?: string[];
};

const ex = (name: string, primary: Muscle[], secondary: Muscle[] = [], aliases?: string[]): ExerciseInfo => ({
  name,
  primary,
  secondary,
  aliases,
});

export const EXERCISES: ExerciseInfo[] = [
  // Chest
  ex('Bench Press', ['Chest'], ['Triceps', 'Front Delts'], ['Flat Bench', 'Barbell Bench']),
  ex('Incline Bench Press', ['Upper Chest'], ['Triceps', 'Front Delts']),
  ex('Decline Bench Press', ['Chest'], ['Triceps']),
  ex('Dumbbell Bench Press', ['Chest'], ['Triceps', 'Front Delts'], ['DB Bench']),
  ex('Incline Dumbbell Press', ['Upper Chest'], ['Triceps', 'Front Delts'], ['Incline DB Press']),
  ex('Close-Grip Bench Press', ['Triceps'], ['Chest', 'Front Delts'], ['CGBP']),
  ex('Machine Chest Press', ['Chest'], ['Triceps', 'Front Delts']),
  ex('Dumbbell Fly', ['Chest'], ['Front Delts'], ['Chest Fly']),
  ex('Cable Crossover', ['Chest'], ['Front Delts'], ['Cable Fly']),
  ex('Pec Deck', ['Chest'], [], ['Machine Fly']),
  ex('Push-Up', ['Chest'], ['Triceps', 'Front Delts', 'Abs'], ['Pushup']),
  ex('Dips', ['Chest', 'Triceps'], ['Front Delts']),

  // Back
  ex('Deadlift', ['Hamstrings', 'Glutes', 'Lower Back'], ['Traps', 'Quads', 'Lats', 'Forearms'], ['Conventional Deadlift']),
  ex('Rack Pull', ['Lower Back', 'Traps', 'Glutes'], ['Hamstrings', 'Forearms']),
  ex('Pull-Up', ['Lats'], ['Biceps', 'Upper Back'], ['Pullup']),
  ex('Chin-Up', ['Lats', 'Biceps'], ['Upper Back'], ['Chinup']),
  ex('Lat Pulldown', ['Lats'], ['Biceps', 'Upper Back']),
  ex('Straight-Arm Pulldown', ['Lats'], ['Triceps']),
  ex('Barbell Row', ['Upper Back', 'Lats'], ['Biceps', 'Rear Delts', 'Lower Back'], ['Bent-Over Row']),
  ex('Pendlay Row', ['Upper Back', 'Lats'], ['Biceps', 'Rear Delts', 'Lower Back']),
  ex('Dumbbell Row', ['Lats', 'Upper Back'], ['Biceps', 'Rear Delts'], ['DB Row', 'One-Arm Row']),
  ex('Seated Cable Row', ['Upper Back', 'Lats'], ['Biceps', 'Rear Delts'], ['Cable Row']),
  ex('T-Bar Row', ['Upper Back', 'Lats'], ['Biceps', 'Rear Delts']),
  ex('Face Pull', ['Rear Delts', 'Upper Back'], ['Traps']),
  ex('Shrug', ['Traps'], ['Forearms'], ['Shrugs']),
  ex('Back Extension', ['Lower Back'], ['Glutes', 'Hamstrings'], ['Hyperextension']),

  // Shoulders
  ex('Overhead Press', ['Front Delts'], ['Side Delts', 'Triceps', 'Upper Chest'], ['OHP', 'Military Press', 'Shoulder Press']),
  ex('Dumbbell Shoulder Press', ['Front Delts'], ['Side Delts', 'Triceps'], ['DB Shoulder Press']),
  ex('Push Press', ['Front Delts', 'Triceps'], ['Side Delts', 'Quads', 'Glutes']),
  ex('Arnold Press', ['Front Delts', 'Side Delts'], ['Triceps']),
  ex('Lateral Raise', ['Side Delts'], ['Traps'], ['Side Raise']),
  ex('Cable Lateral Raise', ['Side Delts'], ['Traps']),
  ex('Front Raise', ['Front Delts'], ['Upper Chest']),
  ex('Reverse Fly', ['Rear Delts'], ['Upper Back'], ['Rear Delt Fly']),
  ex('Upright Row', ['Side Delts', 'Traps'], ['Biceps']),

  // Arms
  ex('Barbell Curl', ['Biceps'], ['Forearms']),
  ex('Dumbbell Curl', ['Biceps'], ['Forearms'], ['Bicep Curl']),
  ex('Hammer Curl', ['Biceps', 'Forearms']),
  ex('Preacher Curl', ['Biceps']),
  ex('Incline Dumbbell Curl', ['Biceps']),
  ex('Cable Curl', ['Biceps'], ['Forearms']),
  ex('Tricep Pushdown', ['Triceps'], [], ['Cable Pushdown', 'Rope Pushdown']),
  ex('Overhead Tricep Extension', ['Triceps']),
  ex('Skull Crusher', ['Triceps'], [], ['Lying Tricep Extension']),
  ex('Tricep Kickback', ['Triceps']),
  ex('Wrist Curl', ['Forearms']),

  // Legs
  ex('Back Squat', ['Quads', 'Glutes'], ['Adductors', 'Hamstrings', 'Lower Back'], ['Squat', 'Barbell Squat']),
  ex('Front Squat', ['Quads'], ['Glutes', 'Abs', 'Upper Back']),
  ex('Goblet Squat', ['Quads', 'Glutes'], ['Abs']),
  ex('Hack Squat', ['Quads'], ['Glutes']),
  ex('Leg Press', ['Quads', 'Glutes'], ['Adductors', 'Hamstrings']),
  ex('Bulgarian Split Squat', ['Quads', 'Glutes'], ['Adductors', 'Hamstrings'], ['Split Squat', 'BSS']),
  ex('Lunge', ['Quads', 'Glutes'], ['Hamstrings', 'Adductors'], ['Lunges', 'Walking Lunge']),
  ex('Step-Up', ['Quads', 'Glutes'], ['Hamstrings']),
  ex('Romanian Deadlift', ['Hamstrings', 'Glutes'], ['Lower Back', 'Forearms'], ['RDL']),
  ex('Sumo Deadlift', ['Glutes', 'Quads', 'Adductors'], ['Hamstrings', 'Lower Back', 'Traps']),
  ex('Good Morning', ['Hamstrings', 'Lower Back'], ['Glutes']),
  ex('Leg Extension', ['Quads']),
  ex('Lying Leg Curl', ['Hamstrings'], ['Calves'], ['Leg Curl']),
  ex('Seated Leg Curl', ['Hamstrings']),
  ex('Hip Thrust', ['Glutes'], ['Hamstrings']),
  ex('Glute Bridge', ['Glutes'], ['Hamstrings']),
  ex('Hip Adduction', ['Adductors']),
  ex('Hip Abduction', ['Glutes']),
  ex('Standing Calf Raise', ['Calves'], [], ['Calf Raise']),
  ex('Seated Calf Raise', ['Calves']),
  ex('Power Clean', ['Glutes', 'Hamstrings', 'Traps'], ['Quads', 'Upper Back', 'Calves'], ['Clean']),

  // Core
  ex('Plank', ['Abs'], ['Obliques', 'Front Delts']),
  ex('Side Plank', ['Obliques'], ['Abs']),
  ex('Crunch', ['Abs'], [], ['Crunches']),
  ex('Cable Crunch', ['Abs'], ['Obliques']),
  ex('Hanging Leg Raise', ['Abs', 'Hip Flexors'], ['Obliques', 'Forearms'], ['Leg Raise']),
  ex('Ab Wheel Rollout', ['Abs'], ['Lats', 'Obliques'], ['Ab Wheel']),
  ex('Russian Twist', ['Obliques'], ['Abs']),
];

/** Lowercase, letters and digits only, so "pull up", "Pull-Up" and "pullup" all match. */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

const byName = new Map<string, ExerciseInfo>();
for (const e of EXERCISES) {
  for (const n of [e.name, ...(e.aliases ?? [])]) byName.set(norm(n), e);
}

/** Library entry for a name or alias, or else the user's own exercise with that name. */
export const findExercise = (name: string, custom: ExerciseInfo[]) =>
  byName.get(norm(name)) ?? custom.find((e) => liftKey(e.name) === liftKey(name));

/**
 * Search by name, alias or muscle. Every word must match something, so
 * "incline press" and "chest dumbbell" both work. Name matches rank first.
 */
export function searchExercises(list: ExerciseInfo[], query: string): ExerciseInfo[] {
  const words = query.toLowerCase().split(/\s+/).map(norm).filter(Boolean);
  if (words.length === 0) return list;

  const scored: { e: ExerciseInfo; score: number }[] = [];
  for (const e of list) {
    const names = [e.name, ...(e.aliases ?? [])].map(norm);
    const muscles = [...e.primary, ...e.secondary].map(norm);
    let score = 0;
    let ok = true;
    for (const w of words) {
      if (names.some((n) => n.startsWith(w))) score += 3;
      else if (names.some((n) => n.includes(w))) score += 2;
      else if (e.primary.some((m) => norm(m).includes(w))) score += 1;
      else if (muscles.some((m) => m.includes(w))) score += 0.5;
      else {
        ok = false;
        break;
      }
    }
    if (ok) scored.push({ e, score });
  }
  return scored.sort((a, b) => b.score - a.score || a.e.name.localeCompare(b.e.name)).map((s) => s.e);
}

export const describeMuscles = (e: ExerciseInfo) =>
  [e.primary.join(', '), e.secondary.join(', ')].filter(Boolean).join('  ·  ') || 'Custom exercise';

/** All muscles hit by a set of exercises; anything primary anywhere is not repeated as secondary. */
export function musclesFor(names: string[], custom: ExerciseInfo[]) {
  const primary = new Set<Muscle>();
  const secondary = new Set<Muscle>();
  for (const n of names) {
    const info = findExercise(n, custom);
    info?.primary.forEach((m) => primary.add(m));
    info?.secondary.forEach((m) => secondary.add(m));
  }
  primary.forEach((m) => secondary.delete(m));
  return { primary: [...primary], secondary: [...secondary] };
}
