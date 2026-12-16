import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { ExercisePicker, MuscleTags } from '@/components/exercise-picker';
import { MusclePicture } from '@/components/muscle-picture';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Empty, Field, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { describeMuscles, findExercise, musclesFor } from '@/lib/exercises';
import { useWorkouts } from '@/lib/store';
import {
  computeMaxes,
  findPRs,
  formatDate,
  formatSets,
  lastTime,
  type Draft,
  type DraftExercise,
  type DraftSet,
  type Workout,
} from '@/lib/workouts';

/** Which exercise the picker fills in: new ones, or an existing card being changed. */
type PickerTarget = { mode: 'add' } | { mode: 'replace'; key: number } | null;

type Props = {
  draft: Draft;
  onChange: (change: (d: Draft) => Draft) => void;
  /** Leave the workout, after saving or discarding it. */
  onClose: () => void;
};

export function WorkoutEditor({ draft, onChange, onClose }: Props) {
  const theme = useTheme();
  const { workouts, addWorkout, customExercises } = useWorkouts();
  const [picker, setPicker] = useState<PickerTarget>(null);

  const { name, exercises } = draft;
  const usedNames = computeMaxes(workouts).map((r) => r.name);
  const muscles = musclesFor(exercises.map((e) => e.name), customExercises);

  const setExercises = (change: (list: DraftExercise[]) => DraftExercise[]) =>
    onChange((d) => ({ ...d, exercises: change(d.exercises) }));
  const updateExercise = (key: number, change: (e: DraftExercise) => DraftExercise) =>
    setExercises((list) => list.map((e) => (e.key === key ? change(e) : e)));

  const onPick = (names: string[]) => {
    if (picker?.mode === 'replace') updateExercise(picker.key, (e) => ({ ...e, name: names[0] }));
    else {
      setExercises((list) => {
        const next = Math.max(0, ...list.map((e) => e.key)) + 1;
        return [...list, ...names.map((n, i) => ({ key: next + i, name: n, sets: [{ weight: '', reps: '' }] }))];
      });
    }
    setPicker(null);
  };

  const cancel = () => {
    if (exercises.length === 0 && !name.trim()) return onClose();
    Alert.alert('Discard this workout?', 'Everything you entered will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: onClose },
    ]);
  };

  const finish = () => {
    const cleaned = exercises
      .map((e) => ({
        name: e.name.trim(),
        sets: e.sets
          .map((s) => ({ weight: parseFloat(s.weight), reps: parseInt(s.reps, 10) }))
          .filter((s) => s.weight > 0 && s.reps > 0),
      }))
      .filter((e) => e.name && e.sets.length > 0);

    if (cleaned.length === 0) {
      Alert.alert(
        'Nothing to save',
        'Add an exercise with at least one set (weight and reps).',
      );
      return;
    }

    const save = () => {
      const workout: Workout = {
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || undefined,
        date: new Date().toISOString(),
        kind: 'workout',
        exercises: cleaned,
      };
      const prs = findPRs(workouts, workout);
      addWorkout(workout);
      onClose();
      Alert.alert(
        prs.length ? 'New PR! 🎉' : 'Saved',
        prs.length ? prs.join('\n') : 'Workout saved to your history.',
      );
    };

    const countSets = (list: { sets: unknown[] }[]) => list.reduce((n, e) => n + e.sets.length, 0);
    const missing = countSets(exercises) - countSets(cleaned);
    if (missing === 0) return save();
    Alert.alert(
      'Some sets aren’t filled in',
      `${missing} ${missing === 1 ? 'set is' : 'sets are'} missing weight or reps and won’t be saved.`,
      [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Finish anyway', onPress: save },
      ],
    );
  };

  return (
    <Screen
      header={
        <>
          <Button variant="text" label="Cancel" onPress={cancel} />
          <ThemedText type="smallBold" themeColor="textSecondary">
            Workout
          </ThemedText>
          <Button label="Finish" onPress={finish} />
        </>
      }>
      <Field
        accessibilityLabel="Workout name"
        placeholder="Name this workout"
        value={name}
        onChangeText={(text) => onChange((d) => ({ ...d, name: text }))}
        autoCapitalize="words"
        returnKeyType="done"
        style={styles.workoutName}
      />

      {exercises.length === 0 && (
        <Empty>
          Add your exercises, then fill in the weight and reps for each set.
        </Empty>
      )}

      {exercises.map((ex) => (
        <ExerciseCard
          key={ex.key}
          exercise={ex}
          last={lastTime(workouts, ex.name)}
          onChange={(change) => updateExercise(ex.key, change)}
          onChangeName={() => setPicker({ mode: 'replace', key: ex.key })}
          onRemove={() => setExercises((list) => list.filter((e) => e.key !== ex.key))}
        />
      ))}

      <Button
        variant={exercises.length === 0 ? 'primary' : 'secondary'}
        label="+ Add exercises"
        onPress={() => setPicker({ mode: 'add' })}
      />

      {muscles.primary.length + muscles.secondary.length > 0 && (
        <View style={[styles.muscles, { borderTopColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            Muscles worked
          </ThemedText>
          <MuscleTags primary={muscles.primary} secondary={muscles.secondary} />
        </View>
      )}

      <ExercisePicker
        visible={picker !== null}
        multiple={picker?.mode !== 'replace'}
        usedNames={usedNames}
        onPick={onPick}
        onClose={() => setPicker(null)}
      />
    </Screen>
  );
}

type ExerciseCardProps = {
  exercise: DraftExercise;
  last: ReturnType<typeof lastTime>;
  onChange: (change: (e: DraftExercise) => DraftExercise) => void;
  onChangeName: () => void;
  onRemove: () => void;
};

const NONE: never[] = [];

function ExerciseCard({ exercise, last, onChange, onChangeName, onRemove }: ExerciseCardProps) {
  const theme = useTheme();
  const { customExercises } = useWorkouts();
  const info = findExercise(exercise.name, customExercises);

  const setSet = (i: number, patch: Partial<DraftSet>) =>
    onChange((e) => ({ ...e, sets: e.sets.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));

  return (
    <Card>
      <View style={styles.exerciseHeader}>
        <MusclePicture primary={info?.primary ?? NONE} secondary={info?.secondary ?? NONE} scale={0.55} />
        <View style={styles.exerciseText}>
          <ThemedText style={styles.exerciseName}>{exercise.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {info ? describeMuscles(info) : 'Custom exercise'}
          </ThemedText>
        </View>
      </View>

      {last && (
        <ThemedText type="small" themeColor="textSecondary">
          Last time ({formatDate(last.workout.date)}): {formatSets(last.exercise.sets, last.workout.kind)}
          {last.workout.kind === 'max' ? ' lb (max day)' : ''}
        </ThemedText>
      )}

      <View style={styles.setRow}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.setLabel}>
          Set
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.column}>
          Weight (lb)
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.column}>
          Reps
        </ThemedText>
        <View style={styles.removeSet} />
      </View>

      {exercise.sets.map((s, i) => (
        <View key={i} style={styles.setRow}>
          <ThemedText type="smallBold" style={styles.setLabel}>
            {i + 1}
          </ThemedText>
          <Field
            accessibilityLabel={`Set ${i + 1} weight in pounds`}
            style={styles.numField}
            placeholder="0"
            keyboardType="decimal-pad"
            selectTextOnFocus
            value={s.weight}
            onChangeText={(weight) => setSet(i, { weight })}
          />
          <Field
            accessibilityLabel={`Set ${i + 1} reps`}
            style={styles.numField}
            placeholder="0"
            keyboardType="number-pad"
            selectTextOnFocus
            value={s.reps}
            onChangeText={(reps) => setSet(i, { reps })}
          />
          {exercise.sets.length > 1 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove set ${i + 1}`}
              onPress={() => onChange((e) => ({ ...e, sets: e.sets.filter((_, j) => j !== i) }))}
              style={styles.removeSet}>
              <ThemedText style={{ color: theme.textSecondary }}>✕</ThemedText>
            </Pressable>
          ) : (
            <View style={styles.removeSet} />
          )}
        </View>
      ))}

      <Button
        variant="secondary"
        label="+ Add set"
        // Copy the previous set so repeated sets are one tap.
        onPress={() => onChange((e) => ({ ...e, sets: [...e.sets, { ...e.sets[e.sets.length - 1] }] }))}
      />

      <View style={styles.exerciseActions}>
        <Button variant="text" label="Swap exercise" onPress={onChangeName} />
        <Button variant="danger" label="Remove" onPress={onRemove} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  workoutName: { fontSize: 28, fontWeight: 700, minHeight: 52, paddingHorizontal: 0 },
  muscles: { gap: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.three },
  exerciseHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  exerciseText: { flex: 1 },
  exerciseName: { fontSize: 20, lineHeight: 26, fontWeight: 700 },
  exerciseActions: { flexDirection: 'row', justifyContent: 'space-between' },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  setLabel: { width: 28, textAlign: 'center' },
  column: { flex: 1, textAlign: 'center' },
  numField: { flex: 1, minWidth: 0, textAlign: 'center', fontWeight: 600 },
  removeSet: { width: 36, minHeight: 20, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
});
