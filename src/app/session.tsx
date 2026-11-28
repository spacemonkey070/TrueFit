import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';

import { Button, Card, Screen, styles } from '@/components/kit';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { dateKey, doneKey, newId, useStore, type SetEntry } from '@/lib/store';
import { formatWeight, fromDisplayWeight, parsePositive, toDisplayWeight } from '@/lib/units';

type Row = { weight: string; reps: string };

export default function SessionScreen() {
  const { workoutId, taskId } = useLocalSearchParams<{ workoutId: string; taskId?: string }>();
  const t = useTheme();
  const { state, update } = useStore();
  const { units } = state;
  const workout = state.workouts.find((w) => w.id === workoutId);

  // Last logged set per exercise, used as a hint and to prefill the weight.
  const last = new Map<string, SetEntry>();
  for (const s of [...state.sessions].sort((a, b) => a.date.localeCompare(b.date))) for (const set of s.sets) last.set(set.exercise, set);

  const [rows, setRows] = useState<Record<string, Row[]>>(() =>
    Object.fromEntries(
      (workout?.exercises ?? []).map((e) => {
        const prev = last.get(e);
        return [e, [{ weight: prev ? String(toDisplayWeight(prev.weightKg, units)) : '', reps: '' }]];
      }),
    ),
  );

  if (!workout) return <ThemedText>Workout not found.</ThemedText>;

  const edit = (exercise: string, i: number, field: keyof Row, value: string) =>
    setRows((r) => ({ ...r, [exercise]: r[exercise].map((row, j) => (j === i ? { ...row, [field]: value } : row)) }));
  const addSet = (exercise: string) =>
    setRows((r) => ({ ...r, [exercise]: [...r[exercise], { ...r[exercise][r[exercise].length - 1], reps: '' }] }));

  const finish = () => {
    const sets: SetEntry[] = workout.exercises.flatMap((exercise) =>
      rows[exercise].flatMap((row) => {
        const w = parsePositive(row.weight);
        const reps = parsePositive(row.reps);
        return w && reps ? [{ exercise, weightKg: fromDisplayWeight(w, units), reps: Math.round(reps) }] : [];
      }),
    );
    if (!sets.length) return Alert.alert('Log at least one set with weight and reps');
    const today = new Date();
    update((s) => ({
      ...s,
      sessions: [...s.sessions, { id: newId(), workoutId: workout.id, date: dateKey(today), sets }],
      done: taskId && !s.done.includes(doneKey(taskId, today)) ? [...s.done, doneKey(taskId, today)] : s.done,
    }));
    router.back();
  };

  const inputStyle = [styles.input, { flex: 1, color: t.text, backgroundColor: t.background, borderColor: t.backgroundSelected }];

  return (
    <Screen>
      <ThemedText type="subtitle">{workout.name}</ThemedText>
      {workout.exercises.map((exercise) => {
        const prev = last.get(exercise);
        return (
          <Card key={exercise} title={exercise}>
            {prev && (
              <ThemedText type="small" themeColor="textSecondary">
                Last: {formatWeight(prev.weightKg, units)} × {prev.reps}
              </ThemedText>
            )}
            {rows[exercise].map((row, i) => (
              <View key={i} style={styles.row}>
                <ThemedText type="small" themeColor="textSecondary" style={{ width: 44 }}>
                  Set {i + 1}
                </ThemedText>
                <TextInput
                  accessibilityLabel={`${exercise} set ${i + 1} weight`}
                  placeholder={units}
                  placeholderTextColor={t.textSecondary}
                  keyboardType="decimal-pad"
                  value={row.weight}
                  onChangeText={(v) => edit(exercise, i, 'weight', v)}
                  style={inputStyle}
                />
                <TextInput
                  accessibilityLabel={`${exercise} set ${i + 1} reps`}
                  placeholder="reps"
                  placeholderTextColor={t.textSecondary}
                  keyboardType="number-pad"
                  value={row.reps}
                  onChangeText={(v) => edit(exercise, i, 'reps', v)}
                  style={inputStyle}
                />
              </View>
            ))}
            <Button kind="plain" label="+ Add set" onPress={() => addSet(exercise)} />
          </Card>
        );
      })}
      <Button label="Finish workout" onPress={finish} />
    </Screen>
  );
}
