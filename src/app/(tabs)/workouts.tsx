import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo } from 'react';

import { useTheme } from '@/components/theme';
import { Body, Button, Card, Empty, H2, ListItem, Screen } from '@/components/ui';
import { formatTime, toDateKey } from '@/lib/date';
import { buildRecords } from '@/lib/records';
import { startSession } from '@/lib/sessions';
import { tasksForWeekday, useStore } from '@/lib/store';
import { formatWeight, weightUnit } from '@/lib/units';

export default function WorkoutsScreen() {
  const t = useTheme();
  const workouts = useStore((s) => s.workouts);
  const tasks = useStore((s) => s.tasks);
  const sessions = useStore((s) => s.sessions);
  const units = useStore((s) => s.profile.units);
  const unit = weightUnit(units);

  const today = toDateKey();
  const todaysWorkoutTasks = tasksForWeekday(tasks, new Date().getDay()).filter(
    (x) => x.kind === 'workout' && x.workoutId,
  );
  const openSessions = sessions.filter((s) => !s.finishedAt);
  const records = useMemo(() => buildRecords(sessions), [sessions]);
  const history = useMemo(
    () =>
      sessions
        .filter((s) => s.finishedAt)
        .sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))
        .slice(0, 10),
    [sessions],
  );

  return (
    <Screen>
      <Card>
        <H2>Today's workout</H2>
        {openSessions.map((s) => (
          <ListItem
            key={s.id}
            title={`Resume: ${s.workoutName}`}
            subtitle={`Started ${new Date(s.startedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`}
            right={<Ionicons name="play-circle" size={28} color={t.primary} />}
            onPress={() => router.push({ pathname: '/session/[id]', params: { id: s.id } })}
          />
        ))}
        {todaysWorkoutTasks.length === 0 && openSessions.length === 0 ? (
          <Empty>No workout scheduled today. Schedule one from the Week tab, or start any workout below.</Empty>
        ) : null}
        {todaysWorkoutTasks.map((task) => {
          const w = workouts.find((x) => x.id === task.workoutId);
          if (!w) return null;
          const finished = sessions.some((s) => s.finishedAt && s.taskId === task.id && s.date === today);
          return (
            <Button
              key={task.id}
              title={finished ? `✓ ${w.name} logged` : `Start ${w.name} · ${formatTime(task.time)}`}
              variant={finished ? 'secondary' : 'primary'}
              onPress={() => startSession(w, task.id)}
              style={{ marginTop: 8 }}
            />
          );
        })}
      </Card>

      <Card>
        <H2 right={<Button small variant="ghost" title="+ New" onPress={() => router.push({ pathname: '/workout/[id]', params: { id: 'new' } })} />}>
          My workouts
        </H2>
        {workouts.length === 0 ? <Empty>Create a workout, like "Push Day", with its exercises.</Empty> : null}
        {workouts.map((w) => (
          <ListItem
            key={w.id}
            title={w.name}
            subtitle={w.exercises.map((e) => e.name).join(', ') || 'No exercises'}
            onPress={() => router.push({ pathname: '/workout/[id]', params: { id: w.id } })}
            right={<Button small variant="secondary" title="Start" onPress={() => startSession(w, null)} />}
          />
        ))}
      </Card>

      <Card>
        <H2>Personal records</H2>
        {records.length === 0 ? <Empty>Finish a workout to see your records.</Empty> : null}
        {records.map((r) => (
          <ListItem
            key={r.name}
            title={r.name}
            subtitle={
              r.top
                ? `Max ${formatWeight(r.top.weight)} ${unit} × ${r.top.reps} · est. 1RM ${Math.round(r.estimated1RM ?? 0)} ${unit}`
                : undefined
            }
            right={<Ionicons name="chevron-forward" size={18} color={t.muted} />}
            onPress={() => router.push({ pathname: '/exercise/[name]', params: { name: r.name } })}
          />
        ))}
      </Card>

      <Card>
        <H2>Recent sessions</H2>
        {history.length === 0 ? <Empty>No sessions yet.</Empty> : null}
        {history.map((s) => {
          const sets = s.exercises.reduce((n, e) => n + e.sets.length, 0);
          const volume = s.exercises.reduce(
            (n, e) => n + e.sets.reduce((m, x) => m + x.weight * x.reps, 0),
            0,
          );
          return (
            <ListItem
              key={s.id}
              title={s.workoutName}
              subtitle={`${s.date} · ${sets} sets · ${Math.round(volume).toLocaleString()} ${unit} volume`}
              onPress={() => router.push({ pathname: '/session/[id]', params: { id: s.id } })}
            />
          );
        })}
        {history.length ? <Body muted style={{ marginTop: 8 }}>Tap a session to view or edit it.</Body> : null}
      </Card>
    </Screen>
  );
}
