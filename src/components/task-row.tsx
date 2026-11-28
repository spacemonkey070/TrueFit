import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button, styles } from '@/components/kit';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { doneKey, useStore, type Task } from '@/lib/store';

/** One scheduled item on a given date: tap the circle to check it off, tap the title to edit. */
export function TaskRow({ task, date }: { task: Task; date: Date }) {
  const t = useTheme();
  const { state, update } = useStore();
  const key = doneKey(task.id, date);
  const done = state.done.includes(key);
  // shortcut: manual check-off for now; NFC-token check-off replaces this toggle later.
  const toggle = () => update((s) => ({ ...s, done: done ? s.done.filter((k) => k !== key) : [...s.done, key] }));
  const workout = state.workouts.find((w) => w.id === task.workoutId);

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={`Mark ${task.title} done`}
        hitSlop={8}
        onPress={toggle}
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          borderWidth: 2,
          borderColor: t.accent,
          backgroundColor: done ? t.accent : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {done && <ThemedText style={{ color: '#fff', lineHeight: 18 }}>✓</ThemedText>}
      </Pressable>
      <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/task', params: { id: task.id } })}>
        <ThemedText style={{ textDecorationLine: done ? 'line-through' : 'none' }}>{task.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {task.time}
          {workout ? ` · ${workout.name}` : ''}
        </ThemedText>
      </Pressable>
      {workout && !done && (
        <Button
          label="Start"
          onPress={() => router.push({ pathname: '/session', params: { workoutId: workout.id, taskId: task.id } })}
        />
      )}
    </View>
  );
}
