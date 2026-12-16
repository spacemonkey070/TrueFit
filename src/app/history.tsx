import { Alert, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Empty, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWorkouts } from '@/lib/store';
import { formatDate, formatSets } from '@/lib/workouts';

export default function HistoryScreen() {
  const { workouts, deleteWorkout } = useWorkouts();
  const theme = useTheme();

  const confirmDelete = (id: string) =>
    Alert.alert('Delete this workout?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteWorkout(id) },
    ]);

  return (
    <Screen title="History">
      {workouts.length === 0 && <Empty>No workouts yet. Finish one on the Workout tab and it will show up here.</Empty>}

      {workouts.map((w) => {
        const isMax = w.kind === 'max';
        const totalSets = w.exercises.reduce((n, e) => n + e.sets.length, 0);
        return (
          <Card key={w.id}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                {w.name && <ThemedText style={styles.name}>{w.name}</ThemedText>}
                <ThemedText type="smallBold">{formatDate(w.date)}</ThemedText>
                <ThemedText type="small" style={{ color: isMax ? theme.gold : theme.accent }}>
                  {isMax ? '🏆 Max Day' : `Workout · ${totalSets} sets`}
                </ThemedText>
              </View>
              <Button variant="danger" label="Delete" onPress={() => confirmDelete(w.id)} />
            </View>
            {w.exercises.map((e, i) => (
              <View key={i} style={styles.exercise}>
                <ThemedText style={{ flex: 1 }}>{e.name}</ThemedText>
                <ThemedText themeColor="textSecondary" style={styles.sets}>
                  {formatSets(e.sets, w.kind)}
                  {isMax ? ' lb' : ''}
                </ThemedText>
              </View>
            ))}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 20, fontWeight: 700 },
  row: { flexDirection: 'row', alignItems: 'center' },
  exercise: { flexDirection: 'row', gap: Spacing.three },
  sets: { flexShrink: 1, textAlign: 'right' },
});
