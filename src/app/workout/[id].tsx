import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useTheme } from '@/components/theme';
import { Body, Button, Card, Field, H2, Row, Screen } from '@/components/ui';
import { newId } from '@/lib/id';
import { useStore } from '@/lib/store';
import type { ExerciseTemplate } from '@/lib/types';

interface Draft {
  id: string;
  name: string;
  sets: string;
  reps: string;
}

export default function WorkoutEditor() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const existing = useStore((s) => s.workouts.find((w) => w.id === id));
  const upsertWorkout = useStore((s) => s.upsertWorkout);
  const removeWorkout = useStore((s) => s.removeWorkout);

  const [name, setName] = useState(existing?.name ?? '');
  const [rows, setRows] = useState<Draft[]>(
    existing?.exercises.map((e) => ({ id: e.id, name: e.name, sets: String(e.targetSets), reps: String(e.targetReps) })) ?? [
      { id: newId(), name: '', sets: '3', reps: '8' },
    ],
  );

  const update = (i: number, patch: Partial<Draft>) =>
    setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  const move = (i: number, dir: -1 | 1) =>
    setRows((r) => {
      const j = i + dir;
      if (j < 0 || j >= r.length) return r;
      const copy = [...r];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  const save = () => {
    if (!name.trim()) return Alert.alert('Name the workout');
    const exercises: ExerciseTemplate[] = rows
      .filter((r) => r.name.trim())
      .map((r) => ({
        id: r.id,
        name: r.name.trim(),
        targetSets: Math.max(1, Number(r.sets) || 1),
        targetReps: Math.max(1, Number(r.reps) || 1),
      }));
    if (exercises.length === 0) return Alert.alert('Add at least one exercise');
    upsertWorkout({ id: existing?.id ?? newId(), name: name.trim(), exercises });
    router.back();
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: existing ? 'Edit workout' : 'New workout' }} />
      <Card>
        <Field label="Workout name" value={name} onChangeText={setName} placeholder="e.g. Push Day" />
      </Card>
      <Card>
        <H2>Exercises</H2>
        {rows.map((row, i) => (
          <View key={row.id} style={{ borderBottomWidth: 0.5, borderColor: t.border, paddingBottom: 8, marginBottom: 8 }}>
            <Row>
              <View style={{ flex: 1 }}>
                <Field value={row.name} onChangeText={(v) => update(i, { name: v })} placeholder={`Exercise ${i + 1}, e.g. Bench Press`} />
              </View>
              <Pressable onPress={() => move(i, -1)} hitSlop={8}>
                <Ionicons name="arrow-up" size={20} color={t.muted} />
              </Pressable>
              <Pressable onPress={() => move(i, 1)} hitSlop={8}>
                <Ionicons name="arrow-down" size={20} color={t.muted} />
              </Pressable>
              <Pressable onPress={() => setRows((r) => r.filter((_, j) => j !== i))} hitSlop={8}>
                <Ionicons name="trash-outline" size={20} color={t.danger} />
              </Pressable>
            </Row>
            <Row>
              <View style={{ flex: 1 }}>
                <Field label="Sets" value={row.sets} onChangeText={(v) => update(i, { sets: v })} keyboardType="number-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Target reps" value={row.reps} onChangeText={(v) => update(i, { reps: v })} keyboardType="number-pad" />
              </View>
            </Row>
          </View>
        ))}
        <Button
          title="+ Add exercise"
          variant="secondary"
          onPress={() => setRows((r) => [...r, { id: newId(), name: '', sets: '3', reps: '8' }])}
        />
        <Body muted style={{ marginTop: 10 }}>
          Use the same exercise name across workouts so your records combine.
        </Body>
      </Card>
      <Button title="Save workout" onPress={save} />
      {existing ? (
        <Button
          title="Delete workout"
          variant="danger"
          onPress={() =>
            Alert.alert('Delete workout?', 'Past sessions and records are kept.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () => {
                  removeWorkout(existing.id);
                  router.back();
                },
              },
            ])
          }
        />
      ) : null}
    </Screen>
  );
}
