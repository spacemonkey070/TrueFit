import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { ExercisePicker, MuscleTags } from '@/components/exercise-picker';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Empty, Field, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { findExercise, musclesFor } from '@/lib/exercises';
import { useWorkouts } from '@/lib/store';
import {
  computeMaxes,
  findPRs,
  formatDate,
  formatSets,
  lastTime,
  type Workout,
  type WorkoutKind,
} from '@/lib/workouts';

type DraftSet = { weight: string; reps: string };
type DraftExercise = { key: number; name: string; sets: DraftSet[] };

let nextKey = 1;
const newExercise = (name: string): DraftExercise => ({ key: nextKey++, name, sets: [{ weight: '', reps: '' }] });

/** Which exercise the picker fills in: a new one, or an existing card being changed. */
type PickerTarget = { mode: 'add' } | { mode: 'replace'; key: number } | null;

export default function LogScreen() {
  const theme = useTheme();
  const { workouts, addWorkout, customExercises } = useWorkouts();
  const [kind, setKind] = useState<WorkoutKind>('workout');
  const [started, setStarted] = useState(false);
  const [name, setName] = useState('');
  const [exercises, setExercises] = useState<DraftExercise[]>([]);
  const [picker, setPicker] = useState<PickerTarget>(null);

  const isMax = kind === 'max';
  const usedNames = computeMaxes(workouts).map((r) => r.name);
  const muscles = musclesFor(exercises.map((e) => e.name), customExercises);

  const updateExercise = (key: number, change: (e: DraftExercise) => DraftExercise) =>
    setExercises((list) => list.map((e) => (e.key === key ? change(e) : e)));

  const onPick = (name: string) => {
    if (picker?.mode === 'replace') updateExercise(picker.key, (e) => ({ ...e, name }));
    else setExercises((list) => [...list, newExercise(name)]);
    setPicker(null);
  };

  const close = () => {
    setExercises([]);
    setName('');
    setStarted(false);
  };

  const cancel = () => {
    if (exercises.length === 0 && !name.trim()) return close();
    Alert.alert(isMax ? 'Discard this max day?' : 'Discard this workout?', 'Everything you entered will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: close },
    ]);
  };

  const save = () => {
    const cleaned = exercises
      .map((e) => ({
        name: e.name.trim(),
        sets: e.sets
          .map((s) => ({ weight: parseFloat(s.weight), reps: isMax ? 1 : parseInt(s.reps, 10) }))
          .filter((s) => s.weight > 0 && s.reps > 0),
      }))
      .filter((e) => e.name && e.sets.length > 0);

    if (cleaned.length === 0) {
      Alert.alert(
        'Nothing to save',
        isMax ? 'Add a lift and enter a weight.' : 'Add an exercise with at least one set (weight and reps).',
      );
      return;
    }

    const workout: Workout = {
      id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim() || undefined,
      date: new Date().toISOString(),
      kind,
      exercises: cleaned,
    };
    const prs = findPRs(workouts, workout);
    addWorkout(workout);
    close();
    Alert.alert(
      prs.length ? 'New PR! 🎉' : 'Saved',
      prs.length ? prs.join('\n') : `${isMax ? 'Max day' : 'Workout'} saved to your history.`,
    );
  };

  const kindSwitch = (
    <Segmented
      value={kind}
      onChange={setKind}
      options={[
        { value: 'workout', label: 'Workout' },
        { value: 'max', label: 'Max Day' },
      ]}
    />
  );

  if (!started) {
    return (
      <Screen title="Log">
        {kindSwitch}
        <Button label={isMax ? '+ Add max day' : '+ Add workout'} onPress={() => setStarted(true)} />
      </Screen>
    );
  }

  return (
    <Screen title={isMax ? 'New max day' : 'New workout'}>
      {kindSwitch}
      <Field
        accessibilityLabel={isMax ? 'Max day name' : 'Workout name'}
        placeholder={isMax ? 'Name (optional)' : 'Name (optional), like Push Day'}
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        returnKeyType="done"
        style={{ backgroundColor: theme.backgroundElement }}
      />
      <ThemedText type="small" themeColor="textSecondary">
        {isMax
          ? 'Add a lift and enter each attempt. Your heaviest attempt becomes your max.'
          : 'Add exercises, then enter the weight (lb) and reps for every set.'}
      </ThemedText>

      {exercises.length === 0 && (
        <Empty>Tap “{isMax ? '+ Add lift' : '+ Add exercise'}” to search the exercise list.</Empty>
      )}

      {exercises.map((ex, i) => (
        <ExerciseCard
          key={ex.key}
          index={i}
          exercise={ex}
          isMax={isMax}
          last={lastTime(workouts, ex.name)}
          onChange={(change) => updateExercise(ex.key, change)}
          onChangeName={() => setPicker({ mode: 'replace', key: ex.key })}
          onRemove={() => setExercises((list) => list.filter((e) => e.key !== ex.key))}
        />
      ))}

      <Button
        variant="secondary"
        label={isMax ? '+ Add lift' : '+ Add exercise'}
        onPress={() => setPicker({ mode: 'add' })}
      />

      {muscles.primary.length + muscles.secondary.length > 0 && (
        <Card>
          <ThemedText type="smallBold" themeColor="textSecondary">
            MUSCLES WORKED
          </ThemedText>
          <MuscleTags primary={muscles.primary} secondary={muscles.secondary} />
        </Card>
      )}

      {exercises.length > 0 && <Button label={isMax ? 'Save max day' : 'Save workout'} onPress={save} />}
      <Button variant="danger" label="Cancel" onPress={cancel} />

      <ExercisePicker
        visible={picker !== null}
        usedNames={usedNames}
        onPick={onPick}
        onClose={() => setPicker(null)}
      />
    </Screen>
  );
}

type ExerciseCardProps = {
  index: number;
  exercise: DraftExercise;
  isMax: boolean;
  last: ReturnType<typeof lastTime>;
  onChange: (change: (e: DraftExercise) => DraftExercise) => void;
  onChangeName: () => void;
  onRemove: () => void;
};

function ExerciseCard({ index, exercise, isMax, last, onChange, onChangeName, onRemove }: ExerciseCardProps) {
  const theme = useTheme();
  const { customExercises } = useWorkouts();
  const info = findExercise(exercise.name, customExercises);

  const setSet = (i: number, patch: Partial<DraftSet>) =>
    onChange((e) => ({ ...e, sets: e.sets.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));

  return (
    <Card>
      <View style={styles.headerRow}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {isMax ? `LIFT ${index + 1}` : `EXERCISE ${index + 1}`}
        </ThemedText>
        <Button variant="danger" label="Remove" onPress={onRemove} />
      </View>

      <Pressable onPress={onChangeName} accessibilityHint="Pick a different exercise" style={styles.nameRow}>
        <ThemedText type="default" style={styles.name}>
          {exercise.name}
        </ThemedText>
        <ThemedText type="small" style={{ color: theme.accent }}>
          Change
        </ThemedText>
      </Pressable>

      {info && info.primary.length + info.secondary.length > 0 ? (
        <MuscleTags primary={info.primary} secondary={info.secondary} />
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Custom exercise
        </ThemedText>
      )}

      {last && (
        <ThemedText type="small" themeColor="textSecondary">
          Last time ({formatDate(last.workout.date)}): {formatSets(last.exercise.sets, last.workout.kind)}
          {last.workout.kind === 'max' ? ' lb (max day)' : ''}
        </ThemedText>
      )}

      {exercise.sets.map((s, i) => (
        <View key={i} style={styles.setRow}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.setLabel}>
            {isMax ? `Try ${i + 1}` : `Set ${i + 1}`}
          </ThemedText>
          <Field
            style={styles.numField}
            placeholder="lb"
            keyboardType="decimal-pad"
            value={s.weight}
            onChangeText={(weight) => setSet(i, { weight })}
          />
          <ThemedText themeColor="textSecondary">lb</ThemedText>
          {!isMax && (
            <>
              <ThemedText themeColor="textSecondary">×</ThemedText>
              <Field
                style={styles.numField}
                placeholder="reps"
                keyboardType="number-pad"
                value={s.reps}
                onChangeText={(reps) => setSet(i, { reps })}
              />
            </>
          )}
          {exercise.sets.length > 1 && (
            <Button
              variant="danger"
              label="✕"
              onPress={() => onChange((e) => ({ ...e, sets: e.sets.filter((_, j) => j !== i) }))}
            />
          )}
        </View>
      ))}

      <Button
        variant="text"
        label={isMax ? '+ Add attempt' : '+ Add set'}
        style={{ alignSelf: 'flex-start' }}
        // Copy the previous set so repeated sets are one tap.
        onPress={() => onChange((e) => ({ ...e, sets: [...e.sets, { ...e.sets[e.sets.length - 1] }] }))}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 32 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 32 },
  name: { flex: 1, fontSize: 20, fontWeight: 700 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  setLabel: { width: 48 },
  numField: { flex: 1, textAlign: 'center' },
});
