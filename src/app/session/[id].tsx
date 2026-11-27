import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';

import { useTheme } from '@/components/theme';
import { Body, Button, Card, Empty, Field, H2, Row, Screen } from '@/components/ui';
import { checkOffWithNfc } from '@/lib/checkoff';
import { buildRecords } from '@/lib/records';
import { useStore } from '@/lib/store';
import type { ExerciseLog, WorkoutSession } from '@/lib/types';
import { formatWeight, weightUnit } from '@/lib/units';

export default function SessionScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const sessions = useStore((s) => s.sessions);
  const upsertSession = useStore((s) => s.upsertSession);
  const removeSession = useStore((s) => s.removeSession);
  const unit = weightUnit(useStore((s) => s.profile.units));

  // Records from every *other* finished session, to flag new PRs live.
  const priorRecords = useMemo(
    () => new Map(buildRecords(sessions.filter((s) => s.id !== id)).map((r) => [r.name.toLowerCase(), r])),
    [sessions, id],
  );

  if (!session) {
    return (
      <Screen>
        <Empty>Session not found.</Empty>
      </Screen>
    );
  }

  const setExercises = (exercises: ExerciseLog[]) => upsertSession({ ...session, exercises });
  const updateSet = (ei: number, si: number, field: 'weight' | 'reps', text: string) => {
    const n = Number(text.replace(',', '.'));
    setExercises(
      session.exercises.map((ex, i) =>
        i !== ei ? ex : { ...ex, sets: ex.sets.map((s, j) => (j === si ? { ...s, [field]: Number.isFinite(n) ? n : 0 } : s)) },
      ),
    );
  };
  const addSet = (ei: number) =>
    setExercises(
      session.exercises.map((ex, i) => {
        if (i !== ei) return ex;
        const last = ex.sets[ex.sets.length - 1] ?? { weight: 0, reps: 8 };
        return { ...ex, sets: [...ex.sets, { ...last }] };
      }),
    );
  const removeSet = (ei: number, si: number) =>
    setExercises(session.exercises.map((ex, i) => (i !== ei ? ex : { ...ex, sets: ex.sets.filter((_, j) => j !== si) })));

  const finish = async () => {
    const cleaned: WorkoutSession = {
      ...session,
      exercises: session.exercises
        .map((ex) => ({ ...ex, sets: ex.sets.filter((s) => s.reps > 0) }))
        .filter((ex) => ex.sets.length),
      finishedAt: session.finishedAt ?? new Date().toISOString(),
    };
    upsertSession(cleaned);

    const task = useStore.getState().tasks.find((x) => x.id === session.taskId);
    const alreadyDone = task && useStore.getState().completions[session.date]?.[task.id];
    if (task && !alreadyDone) {
      Alert.alert('Workout saved', 'Scan your token now to check it off?', [
        { text: 'Later', style: 'cancel', onPress: () => router.back() },
        {
          text: 'Scan',
          onPress: async () => {
            await checkOffWithNfc(task, session.date);
            router.back();
          },
        },
      ]);
    } else {
      router.back();
    }
  };

  const discard = () =>
    Alert.alert(session.finishedAt ? 'Delete this session?' : 'Discard workout?', 'Logged sets will be lost.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          removeSession(session.id);
          router.back();
        },
      },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: session.workoutName }} />
      <Body muted>
        {session.date}
        {session.finishedAt ? ' · finished' : ' · in progress'} · weights in {unit}
      </Body>

      {session.exercises.map((ex, ei) => {
        const prior = priorRecords.get(ex.name.trim().toLowerCase());
        return (
          <Card key={`${ex.name}-${ei}`}>
            <H2>{ex.name}</H2>
            {prior?.top ? (
              <Body muted style={{ marginBottom: 8 }}>
                Best: {formatWeight(prior.top.weight)} {unit} × {prior.top.reps}
              </Body>
            ) : null}
            <Row style={{ marginBottom: 4 }}>
              <Text style={{ width: 36, color: t.muted, fontSize: 12 }}>SET</Text>
              <Text style={{ flex: 1, color: t.muted, fontSize: 12 }}>WEIGHT</Text>
              <Text style={{ flex: 1, color: t.muted, fontSize: 12 }}>REPS</Text>
              <View style={{ width: 52 }} />
            </Row>
            {ex.sets.map((set, si) => {
              const isPR =
                set.weight > 0 &&
                set.reps > 0 &&
                (!prior?.top || set.weight > prior.top.weight || (set.weight === prior.top.weight && set.reps < prior.top.reps));
              return (
                <Row key={`${si}-${ex.sets.length}`} style={{ marginBottom: 6 }}>
                  <Text style={{ width: 36, color: t.text, fontWeight: '700' }}>{si + 1}</Text>
                  <NumInput value={set.weight} onChange={(v) => updateSet(ei, si, 'weight', v)} />
                  <NumInput value={set.reps} onChange={(v) => updateSet(ei, si, 'reps', v)} />
                  <View style={{ width: 52, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {isPR ? <Ionicons name="trophy" size={16} color={t.warn} /> : <View style={{ width: 16 }} />}
                    <Pressable onPress={() => removeSet(ei, si)} hitSlop={8} accessibilityLabel="Remove set">
                      <Ionicons name="close" size={20} color={t.muted} />
                    </Pressable>
                  </View>
                </Row>
              );
            })}
            <Button small variant="ghost" title="+ Add set" onPress={() => addSet(ei)} />
          </Card>
        );
      })}

      <AddExercise onAdd={(name) => setExercises([...session.exercises, { name, sets: [{ weight: 0, reps: 8 }] }])} />

      <Button title={session.finishedAt ? 'Save changes' : 'Finish workout'} onPress={finish} />
      <Button title={session.finishedAt ? 'Delete session' : 'Discard'} variant="ghost" onPress={discard} />
    </Screen>
  );
}

function NumInput({ value, onChange }: { value: number; onChange: (v: string) => void }) {
  const t = useTheme();
  return (
    <TextInput
      defaultValue={value ? formatWeight(value) : ''}
      onChangeText={onChange}
      keyboardType="decimal-pad"
      placeholder="0"
      placeholderTextColor={t.muted}
      selectTextOnFocus
      style={{
        flex: 1,
        minHeight: 42,
        borderWidth: 1,
        borderColor: t.border,
        borderRadius: 8,
        paddingHorizontal: 10,
        color: t.text,
        fontSize: 16,
        backgroundColor: t.card,
      }}
    />
  );
}

function AddExercise({ onAdd }: { onAdd: (name: string) => void }) {
  return (
    <Card>
      <Field
        label="Add an exercise"
        placeholder="Name, then press enter"
        returnKeyType="done"
        onSubmitEditing={(e) => {
          const name = e.nativeEvent.text.trim();
          if (name) onAdd(name);
        }}
      />
    </Card>
  );
}
