import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { Button, Card, Field, Screen } from '@/components/kit';
import { newId, useStore } from '@/lib/store';

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, update } = useStore();
  const existing = state.workouts.find((w) => w.id === id);
  const [name, setName] = useState(existing?.name ?? '');
  const [exercises, setExercises] = useState(existing?.exercises.join('\n') ?? '');

  const save = () => {
    const list = exercises.split('\n').map((e) => e.trim()).filter(Boolean);
    if (!name.trim() || !list.length) return Alert.alert('Add a name and at least one exercise');
    const w = { id: existing?.id ?? newId(), name: name.trim(), exercises: list };
    update((s) => ({ ...s, workouts: existing ? s.workouts.map((x) => (x.id === w.id ? w : x)) : [...s.workouts, w] }));
    router.back();
  };

  const remove = () =>
    Alert.alert('Delete workout?', 'Logged sessions and records are kept.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          update((s) => ({
            ...s,
            workouts: s.workouts.filter((w) => w.id !== id),
            tasks: s.tasks.map((t) => (t.workoutId === id ? { ...t, workoutId: undefined } : t)),
          }));
          router.back();
        },
      },
    ]);

  return (
    <Screen>
      <Card>
        <Field label="Workout name" placeholder="e.g. Push day" value={name} onChangeText={setName} />
        <Field
          label="Exercises (one per line)"
          placeholder={'Bench press\nOverhead press\nDips'}
          multiline
          style={{ minHeight: 160, textAlignVertical: 'top' }}
          value={exercises}
          onChangeText={setExercises}
        />
      </Card>
      <Button label="Save" onPress={save} />
      {existing && <Button kind="danger" label="Delete" onPress={remove} />}
    </Screen>
  );
}
