import { StyleSheet, View } from 'react-native';

import { MusclePicture } from '@/components/muscle-picture';
import { ThemedText } from '@/components/themed-text';
import { Card, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { EXERCISES, findExercise } from '@/lib/exercises';
import { useWorkouts } from '@/lib/store';
import { formatDate, repMax, type RepMax } from '@/lib/workouts';

const LIFTS = ['Deadlift', 'Bench Press', 'Back Squat'].map((name) => EXERCISES.find((e) => e.name === name)!);

export default function MaxesScreen() {
  const { workouts } = useWorkouts();

  return (
    <Screen title="Maxes">
      <ThemedText type="small" themeColor="textSecondary">
        The most you’ve lifted for 1 rep and 3 reps, taken from your workouts.
      </ThemedText>

      {LIFTS.map((lift) => {
        // Also matches other names for the same lift, like "Squat".
        const isLift = (name: string) => findExercise(name, []) === lift;
        return (
          <Card key={lift.name}>
            <View style={styles.header}>
              <MusclePicture primary={lift.primary} secondary={lift.secondary} scale={0.55} />
              <ThemedText style={styles.name}>{lift.name}</ThemedText>
            </View>
            <View style={styles.stats}>
              <Stat label="1 rep max" max={repMax(workouts, isLift, 1)} />
              <Stat label="3 rep max" max={repMax(workouts, isLift, 3)} />
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

function Stat({ label, max: { best, estimated } }: { label: string; max: RepMax }) {
  return (
    <View style={styles.stat}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText style={styles.big} themeColor={best ? 'text' : 'textSecondary'}>
        {best ? best.weight : '—'}
        {best && <ThemedText themeColor="textSecondary"> lb</ThemedText>}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {best ? formatDate(best.date) : 'Not lifted yet'}
      </ThemedText>
      {estimated > (best?.weight ?? 0) && (
        <ThemedText type="small" themeColor="accent">
          Estimated: {estimated} lb
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  name: { flex: 1, fontSize: 20, lineHeight: 26, fontWeight: 700 },
  stats: { flexDirection: 'row', gap: Spacing.three },
  stat: { flex: 1 },
  big: { fontSize: 32, lineHeight: 40, fontWeight: 700 },
});
