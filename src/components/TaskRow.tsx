import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { checkOffWithNfc } from '@/lib/checkoff';
import { formatTime } from '@/lib/date';
import { startSessionForTask } from '@/lib/sessions';
import { useStore } from '@/lib/store';
import type { DateKey, ScheduledTask } from '@/lib/types';

import { useTheme } from './theme';
import { Button } from './ui';

/** One scheduled task on a given date: shows status, NFC check-off, and Start for workouts. */
export function TaskRow({ task, date, isToday }: { task: ScheduledTask; date: DateKey; isToday: boolean }) {
  const t = useTheme();
  const done = useStore((s) => s.completions[date]?.[task.id]);
  const uncomplete = useStore((s) => s.uncompleteTask);
  const [busy, setBusy] = useState(false);

  const onCheck = async () => {
    setBusy(true);
    try {
      await checkOffWithNfc(task, date);
    } finally {
      setBusy(false);
    }
  };

  const onUndo = () =>
    Alert.alert('Mark as not done?', task.title, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Undo', style: 'destructive', onPress: () => uncomplete(date, task.id) },
    ]);

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
        borderBottomWidth: 0.5,
        borderColor: t.border,
      }}
    >
      <Pressable onLongPress={done ? onUndo : undefined} accessibilityLabel={done ? 'Completed' : 'Not completed'}>
        <Ionicons
          name={done ? 'checkmark-circle' : task.kind === 'workout' ? 'barbell-outline' : 'ellipse-outline'}
          size={28}
          color={done ? t.success : t.muted}
        />
      </Pressable>
      <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/task/[id]', params: { id: task.id } })}>
        <Text
          style={{
            color: t.text,
            fontSize: 16,
            fontWeight: '600',
            textDecorationLine: done ? 'line-through' : 'none',
          }}
        >
          {task.title}
        </Text>
        <Text style={{ color: t.muted, fontSize: 13 }}>
          {formatTime(task.time)} · {task.durationMin} min
          {done ? ` · done ${new Date(done.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}
        </Text>
      </Pressable>
      {!done && isToday && task.kind === 'workout' && task.workoutId ? (
        <Button small variant="secondary" title="Start" onPress={() => startSessionForTask(task)} />
      ) : null}
      {!done && isToday ? <Button small title="Scan" loading={busy} onPress={onCheck} /> : null}
    </View>
  );
}
