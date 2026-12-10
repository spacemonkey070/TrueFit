import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card, Empty, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWorkouts } from '@/lib/store';
import { computeMaxes, formatDate } from '@/lib/workouts';

export default function MaxesScreen() {
  const { workouts } = useWorkouts();
  const theme = useTheme();
  const records = computeMaxes(workouts);

  return (
    <Screen title="Maxes">
      <ThemedText type="small" themeColor="textSecondary">
        Tested maxes come from your Max Days. Estimated maxes are calculated from your regular sets (Epley formula).
      </ThemedText>

      {records.length === 0 && <Empty>No lifts yet. Log a Max Day to start tracking your maxes.</Empty>}

      {records.map((r) => (
        <Card key={r.name}>
          <ThemedText type="smallBold">{r.name}</ThemedText>

          <View style={styles.stats}>
            <View style={styles.stat}>
              <ThemedText type="small" themeColor="textSecondary">
                Tested max
              </ThemedText>
              <ThemedText style={[styles.big, { color: r.tested ? theme.gold : theme.textSecondary }]}>
                {r.tested ? `${r.tested.weight}` : '—'}
                {r.tested && <ThemedText themeColor="textSecondary"> lb</ThemedText>}
              </ThemedText>
              {r.tested && (
                <ThemedText type="small" themeColor="textSecondary">
                  {formatDate(r.tested.date)}
                </ThemedText>
              )}
            </View>
            <View style={styles.stat}>
              <ThemedText type="small" themeColor="textSecondary">
                Estimated max
              </ThemedText>
              <ThemedText style={styles.big}>
                {r.estimated ? `${r.estimated.weight}` : '—'}
                {r.estimated && <ThemedText themeColor="textSecondary"> lb</ThemedText>}
              </ThemedText>
              {r.estimated && (
                <ThemedText type="small" themeColor="textSecondary">
                  from {r.estimated.from.weight}×{r.estimated.from.reps}
                </ThemedText>
              )}
            </View>
          </View>

          {r.history.length > 0 && (
            <View style={styles.history}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                MAX DAY HISTORY
              </ThemedText>
              {[...r.history].reverse().map((h, i, list) => {
                const prev = list[i + 1];
                const delta = prev ? h.weight - prev.weight : 0;
                return (
                  <View key={`${h.date}-${i}`} style={styles.historyRow}>
                    <ThemedText type="small" style={{ flex: 1 }}>
                      {formatDate(h.date)}
                    </ThemedText>
                    <ThemedText type="smallBold">{h.weight} lb</ThemedText>
                    <ThemedText
                      type="small"
                      style={[
                        styles.delta,
                        { color: delta > 0 ? theme.accent : delta < 0 ? theme.danger : theme.textSecondary },
                      ]}>
                      {prev ? `${delta > 0 ? '+' : ''}${delta}` : ''}
                    </ThemedText>
                  </View>
                );
              })}
            </View>
          )}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: Spacing.three },
  stat: { flex: 1 },
  big: { fontSize: 32, lineHeight: 40, fontWeight: 700 },
  history: { gap: Spacing.one, marginTop: Spacing.two },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  delta: { width: 48, textAlign: 'right' },
});
