import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Button, Card, Chip, Field, Screen, styles } from '@/components/kit';
import { ThemedText } from '@/components/themed-text';
import { rescheduleReminders } from '@/lib/notifications';
import { DAY_NAMES, newId, useStore, type AppState, type Task } from '@/lib/store';
import { parseTime } from '@/lib/units';

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, update } = useStore();
  const existing = state.tasks.find((x) => x.id === id);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [days, setDays] = useState<number[]>(existing?.days ?? []);
  const [time, setTime] = useState(existing?.time ?? '07:00');
  const [workoutId, setWorkoutId] = useState(existing?.workoutId);

  const commit = (next: (s: AppState) => Task[]) => {
    const tasks = next(state);
    update((s) => ({ ...s, tasks }));
    // Reminders are best-effort; saving the schedule must not depend on them.
    rescheduleReminders(tasks).catch((e) => console.warn('Reminder scheduling failed', e));
    router.back();
  };

  const save = () => {
    const t = parseTime(time);
    if (!title.trim()) return Alert.alert('Add a name');
    if (!days.length) return Alert.alert('Pick at least one day');
    if (!t) return Alert.alert('Time must be HH:MM in 24-hour format, e.g. 18:30');
    const task: Task = { id: existing?.id ?? newId(), title: title.trim(), days: [...days].sort(), time: t, workoutId };
    commit((s) => (existing ? s.tasks.map((x) => (x.id === task.id ? task : x)) : [...s.tasks, task]));
  };

  const toggleDay = (d: number) => setDays((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d]));

  return (
    <Screen>
      <Card>
        <Field label="Name" placeholder="e.g. Push day, Morning run" value={title} onChangeText={setTitle} />
        <Field label="Time (24h)" placeholder="18:30" keyboardType="numbers-and-punctuation" value={time} onChangeText={setTime} />
        <ThemedText type="small" themeColor="textSecondary">
          Days
        </ThemedText>
        <View style={styles.wrap}>
          {DAY_NAMES.map((name, d) => (
            <Chip key={name} label={name} selected={days.includes(d)} onPress={() => toggleDay(d)} />
          ))}
        </View>
      </Card>

      <Card title="Linked workout (optional)">
        {state.workouts.length ? (
          <View style={styles.wrap}>
            <Chip label="None" selected={!workoutId} onPress={() => setWorkoutId(undefined)} />
            {state.workouts.map((w) => (
              <Chip key={w.id} label={w.name} selected={workoutId === w.id} onPress={() => setWorkoutId(w.id)} />
            ))}
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Create a workout in the Workouts tab to link it here.
          </ThemedText>
        )}
      </Card>

      <Button label="Save" onPress={save} />
      {existing && (
        <Button kind="danger" label="Delete" onPress={() => commit((s) => s.tasks.filter((x) => x.id !== existing.id))} />
      )}
    </Screen>
  );
}
