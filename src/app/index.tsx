import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Empty, Screen } from '@/components/ui';
import { WorkoutEditor } from '@/components/workout-editor';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { loadDraft, saveDraft, useWorkouts } from '@/lib/store';
import { draftFrom, formatDate, recentRoutines, type Draft } from '@/lib/workouts';

export default function WorkoutScreen() {
  const theme = useTheme();
  const { workouts } = useWorkouts();
  // The workout in progress. Kept on the phone so closing the app doesn't lose it.
  const [draft, setDraft] = useState(loadDraft);
  useEffect(() => saveDraft(draft), [draft]);

  if (draft) {
    return (
      <WorkoutEditor
        draft={draft}
        onChange={(change: (d: Draft) => Draft) => setDraft((d) => d && change(d))}
        onClose={() => setDraft(null)}
      />
    );
  }

  const routines = recentRoutines(workouts);

  return (
    <Screen
      title="Workout"
      action={<Button label="+ Add workout" onPress={() => setDraft({ name: '', exercises: [] })} />}>
      <View>
        <ThemedText style={styles.heading}>Do again</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Starts with last time’s sets filled in, so you only change what’s different.
        </ThemedText>
      </View>

      {routines.length === 0 && <Empty>Workouts you finish will show up here, ready to repeat.</Empty>}

      {routines.map((w) => (
        <Pressable
          key={w.id}
          accessibilityRole="button"
          accessibilityHint="Starts this workout again"
          onPress={() => setDraft(draftFrom(w))}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
          <Card style={styles.routine}>
            <View style={styles.routineText}>
              <ThemedText style={styles.routineName}>{w.name ?? formatDate(w.date)}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                {w.exercises.map((e) => e.name).join(', ')}
              </ThemedText>
            </View>
            <ThemedText type="smallBold" style={{ color: theme.accent }}>
              Start
            </ThemedText>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 20, lineHeight: 28, fontWeight: 700 },
  routine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  routineText: { flex: 1, gap: 2 },
  routineName: { fontSize: 17, fontWeight: 700 },
});
