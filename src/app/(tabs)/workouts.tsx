import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button, Card, Screen, styles } from '@/components/kit';
import { ThemedText } from '@/components/themed-text';
import { exerciseRecords } from '@/lib/records';
import { useStore } from '@/lib/store';
import { formatWeight } from '@/lib/units';

export default function WorkoutsScreen() {
  const { state } = useStore();
  const today = new Date().getDay();
  const todaysWorkoutIds = new Set(state.tasks.filter((t) => t.days.includes(today) && t.workoutId).map((t) => t.workoutId));
  const records = exerciseRecords(state.sessions);
  const recent = [...state.sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  return (
    <Screen>
      <ThemedText type="subtitle">Workouts</ThemedText>

      <Card title="My workouts" right={<Button kind="plain" label="New" onPress={() => router.push('/workout')} />}>
        {state.workouts.length ? (
          state.workouts.map((w) => (
            <View key={w.id} style={styles.row}>
              <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/workout', params: { id: w.id } })}>
                <ThemedText>
                  {w.name}
                  {todaysWorkoutIds.has(w.id) ? '  · today' : ''}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {w.exercises.join(', ')}
                </ThemedText>
              </Pressable>
              <Button label="Start" onPress={() => router.push({ pathname: '/session', params: { workoutId: w.id } })} />
            </View>
          ))
        ) : (
          <ThemedText themeColor="textSecondary">Create a workout, then link it to days in the Week tab.</ThemedText>
        )}
      </Card>

      <Card title="Records · max weight by reps">
        {records.length ? (
          records.map((r) => (
            <View key={r.exercise}>
              <View style={styles.row}>
                <ThemedText style={{ flex: 1 }}>{r.exercise}</ThemedText>
                <ThemedText type="smallBold">
                  {formatWeight(r.repMaxes[0].weightKg, state.units)} × {r.repMaxes[0].reps}
                </ThemedText>
              </View>
              {r.repMaxes.length > 1 && (
                <ThemedText type="small" themeColor="textSecondary">
                  {r.repMaxes.map((m) => `${m.reps}r: ${formatWeight(m.weightKg, state.units)}`).join(' · ')}
                </ThemedText>
              )}
            </View>
          ))
        ) : (
          <ThemedText themeColor="textSecondary">Log a session to see your records.</ThemedText>
        )}
      </Card>

      {recent.length > 0 && (
        <Card title="Recent sessions">
          {recent.map((s) => (
            <View key={s.id} style={styles.row}>
              <ThemedText style={{ flex: 1 }}>{state.workouts.find((w) => w.id === s.workoutId)?.name ?? 'Workout'}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {s.date} · {s.sets.length} sets
              </ThemedText>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}
