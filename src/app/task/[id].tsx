import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Switch, View } from 'react-native';

import { useTheme } from '@/components/theme';
import { Body, Button, Card, Chip, Field, H2, Row, Screen } from '@/components/ui';
import { isValidTime, WEEKDAY_SHORT } from '@/lib/date';
import { newId } from '@/lib/id';
import { cancelTaskReminders, scheduleTaskReminders } from '@/lib/notifications';
import { useStore } from '@/lib/store';
import type { ScheduledTask, TaskKind, Weekday } from '@/lib/types';

export default function TaskEditor() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const existing = useStore((s) => s.tasks.find((x) => x.id === id));
  const workouts = useStore((s) => s.workouts);
  const tokens = useStore((s) => s.tokens);
  const upsertTask = useStore((s) => s.upsertTask);
  const removeTask = useStore((s) => s.removeTask);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [kind, setKind] = useState<TaskKind>(existing?.kind ?? 'workout');
  const [workoutId, setWorkoutId] = useState<string | null>(existing?.workoutId ?? workouts[0]?.id ?? null);
  const [days, setDays] = useState<Weekday[]>(existing?.days ?? []);
  const [time, setTime] = useState(existing?.time ?? '07:00');
  const [duration, setDuration] = useState(String(existing?.durationMin ?? 60));
  const [tokenId, setTokenId] = useState<string | null>(existing?.nfcTokenId ?? null);
  const [notify, setNotify] = useState(existing?.notify ?? true);
  const [lead, setLead] = useState(String(existing?.reminderMinutesBefore ?? 10));
  const [saving, setSaving] = useState(false);

  const toggleDay = (d: Weekday) =>
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort() as Weekday[]));

  const save = async () => {
    const workoutName = workouts.find((w) => w.id === workoutId)?.name;
    const finalTitle = title.trim() || (kind === 'workout' ? workoutName : '') || '';
    if (!finalTitle) return Alert.alert('Give the task a name');
    if (!isValidTime(time)) return Alert.alert('Time must look like 07:30 (24-hour)');
    if (days.length === 0) return Alert.alert('Pick at least one day');
    if (kind === 'workout' && !workoutId) return Alert.alert('Create a workout first in the Workouts tab');

    const [h, m] = time.trim().split(':');
    const task: ScheduledTask = {
      id: existing?.id ?? newId(),
      title: finalTitle,
      kind,
      workoutId: kind === 'workout' ? workoutId : null,
      days,
      time: `${h.padStart(2, '0')}:${m}`,
      durationMin: Math.max(5, Number(duration) || 30),
      nfcTokenId: tokenId,
      notify,
      reminderMinutesBefore: Math.max(0, Number(lead) || 0),
      notificationIds: existing?.notificationIds ?? [],
      calendarEventId: existing?.calendarEventId ?? null,
    };
    setSaving(true);
    try {
      task.notificationIds = await scheduleTaskReminders(task);
    } catch (e) {
      Alert.alert('Reminders not scheduled', (e as Error).message);
      task.notificationIds = [];
    } finally {
      setSaving(false);
    }
    upsertTask(task);
    router.back();
  };

  const remove = () =>
    Alert.alert('Delete task?', existing?.title, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (existing) {
            await cancelTaskReminders(existing);
            removeTask(existing.id);
          }
          router.back();
        },
      },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: existing ? 'Edit task' : 'New task' }} />
      <Card>
        <Body muted style={{ marginBottom: 6 }}>Type</Body>
        <Row style={{ marginBottom: 12 }}>
          <Chip label="Workout" selected={kind === 'workout'} onPress={() => setKind('workout')} />
          <Chip label="Habit / other" selected={kind === 'habit'} onPress={() => setKind('habit')} />
        </Row>
        {kind === 'workout' ? (
          <>
            <Body muted style={{ marginBottom: 6 }}>Workout</Body>
            {workouts.length === 0 ? (
              <Body muted style={{ marginBottom: 12 }}>No workouts yet. Create one in the Workouts tab.</Body>
            ) : (
              <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>
                {workouts.map((w) => (
                  <Chip key={w.id} label={w.name} selected={workoutId === w.id} onPress={() => setWorkoutId(w.id)} />
                ))}
              </Row>
            )}
          </>
        ) : null}
        <Field
          label="Name"
          value={title}
          onChangeText={setTitle}
          placeholder={kind === 'workout' ? 'Defaults to workout name' : 'e.g. Stretch, Meal prep, Walk'}
        />
      </Card>

      <Card>
        <H2>When</H2>
        <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>
          {WEEKDAY_SHORT.map((label, i) => (
            <Chip key={label} label={label} selected={days.includes(i as Weekday)} onPress={() => toggleDay(i as Weekday)} />
          ))}
        </Row>
        <Row>
          <View style={{ flex: 1 }}>
            <Field label="Time (24h)" value={time} onChangeText={setTime} placeholder="07:00" keyboardType="numbers-and-punctuation" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Duration (min)" value={duration} onChangeText={setDuration} keyboardType="number-pad" />
          </View>
        </Row>
      </Card>

      <Card>
        <H2>Check-off token</H2>
        <Body muted style={{ marginBottom: 10 }}>Pick the token that must be scanned to complete this task.</Body>
        <Row style={{ flexWrap: 'wrap' }}>
          <Chip label="Any token" selected={tokenId === null} onPress={() => setTokenId(null)} />
          {tokens.map((tk) => (
            <Chip key={tk.id} label={tk.label} selected={tokenId === tk.id} onPress={() => setTokenId(tk.id)} />
          ))}
        </Row>
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H2>Reminder notification</H2>
          <Switch value={notify} onValueChange={setNotify} trackColor={{ true: t.primary }} />
        </Row>
        {notify ? (
          <Field label="Minutes before" value={lead} onChangeText={setLead} keyboardType="number-pad" />
        ) : null}
      </Card>

      <Button title="Save" onPress={save} loading={saving} />
      {existing ? <Button title="Delete task" variant="danger" onPress={remove} /> : null}
    </Screen>
  );
}
