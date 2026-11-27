import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/components/theme';
import { Body, Card, Empty, H2, ListItem, Row, Screen, Stat } from '@/components/ui';
import { buildRecords } from '@/lib/records';
import { useStore } from '@/lib/store';
import { formatWeight, weightUnit } from '@/lib/units';

export default function ExerciseScreen() {
  const t = useTheme();
  const { name } = useLocalSearchParams<{ name: string }>();
  const sessions = useStore((s) => s.sessions);
  const unit = weightUnit(useStore((s) => s.profile.units));
  const key = (name ?? '').trim().toLowerCase();

  const record = useMemo(() => buildRecords(sessions).find((r) => r.name.toLowerCase() === key), [sessions, key]);
  const history = useMemo(
    () =>
      sessions
        .filter((s) => s.finishedAt)
        .flatMap((s) =>
          s.exercises.filter((e) => e.name.trim().toLowerCase() === key).map((e) => ({ date: s.date, sets: e.sets, id: s.id })),
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [sessions, key],
  );

  return (
    <Screen>
      <Stack.Screen options={{ title: name }} />
      {!record ? (
        <Empty>No logged sets yet.</Empty>
      ) : (
        <>
          <Card>
            <Row style={{ alignItems: 'flex-start' }}>
              <Stat
                label="Max weight"
                value={record.top ? `${formatWeight(record.top.weight)} ${unit}` : '—'}
                sub={record.top ? `× ${record.top.reps} rep${record.top.reps === 1 ? '' : 's'} · ${record.top.date}` : undefined}
              />
              <Stat label="Est. 1RM" value={`${Math.round(record.estimated1RM ?? 0)} ${unit}`} sub="Epley formula" />
              <Stat label="Sets" value={String(record.totalSets)} sub={`last ${record.lastPerformed}`} />
            </Row>
          </Card>

          <Card>
            <H2>Best weight by reps</H2>
            <Row style={{ paddingBottom: 6 }}>
              <Text style={{ flex: 1, color: t.muted, fontSize: 12 }}>REPS</Text>
              <Text style={{ flex: 1, color: t.muted, fontSize: 12 }}>WEIGHT</Text>
              <Text style={{ flex: 1, color: t.muted, fontSize: 12, textAlign: 'right' }}>DATE</Text>
            </Row>
            {record.byReps.map((r) => (
              <View key={r.reps} style={{ flexDirection: 'row', paddingVertical: 6, borderTopWidth: 0.5, borderColor: t.border }}>
                <Text style={{ flex: 1, color: t.text, fontWeight: '700' }}>{r.reps}</Text>
                <Text style={{ flex: 1, color: t.text }}>
                  {formatWeight(r.weight)} {unit}
                </Text>
                <Text style={{ flex: 1, color: t.muted, textAlign: 'right' }}>{r.date}</Text>
              </View>
            ))}
          </Card>

          <Card>
            <H2>History</H2>
            {history.map((h, i) => (
              <ListItem key={`${h.id}-${i}`} title={h.date} subtitle={h.sets.map((s) => `${formatWeight(s.weight)}×${s.reps}`).join('  ')} />
            ))}
            <Body muted style={{ marginTop: 8 }}>weight × reps per set</Body>
          </Card>
        </>
      )}
    </Screen>
  );
}
