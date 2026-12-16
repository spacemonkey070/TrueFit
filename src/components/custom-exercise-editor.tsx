import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MusclePicture } from '@/components/muscle-picture';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MUSCLES, type ExerciseInfo, type Muscle } from '@/lib/exercises';

type Props = {
  exercise: ExerciseInfo;
  onSave: (exercise: ExerciseInfo) => void;
  onBack: () => void;
};

/** Choose which muscles a custom exercise works, with the picture updating live. */
export function CustomExerciseEditor({ exercise, onSave, onBack }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [primary, setPrimary] = useState(exercise.primary);
  const [secondary, setSecondary] = useState(exercise.secondary);

  // Each tap moves a muscle along: off, main, helper, off.
  const toggle = (m: Muscle) => {
    if (primary.includes(m)) {
      setPrimary(primary.filter((p) => p !== m));
      setSecondary([...secondary, m]);
    } else if (secondary.includes(m)) {
      setSecondary(secondary.filter((s) => s !== m));
    } else {
      setPrimary([...primary, m]);
    }
  };

  return (
    <>
      <View style={styles.header}>
        <ThemedText style={styles.title}>{exercise.name}</ThemedText>
        <Button variant="text" label="Back" onPress={onBack} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.four }]}>
        <MusclePicture primary={primary} secondary={secondary} scale={1.8} />

        <ThemedText type="small" themeColor="textSecondary">
          Tap a muscle once if it’s a main muscle (red), twice if it just helps (light red), and again to clear it.
        </ThemedText>

        <View style={styles.chips}>
          {MUSCLES.map((m) => {
            const state = primary.includes(m) ? 'main' : secondary.includes(m) ? 'helper' : 'off';
            return (
              <Pressable
                key={m}
                accessibilityRole="button"
                accessibilityLabel={`${m}, ${state}`}
                onPress={() => toggle(m)}
                style={[
                  styles.chip,
                  {
                    backgroundColor:
                      state === 'main' ? theme.muscle : state === 'helper' ? theme.muscleLight : theme.backgroundElement,
                  },
                ]}>
                <ThemedText type="smallBold" style={{ color: state === 'main' ? theme.onAccent : theme.text }}>
                  {m}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        <Button label="Save exercise" onPress={() => onSave({ ...exercise, primary, secondary })} />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  title: { flex: 1, fontSize: 20, fontWeight: 700 },
  content: { gap: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { minHeight: 44, justifyContent: 'center', borderRadius: 999, paddingHorizontal: Spacing.three },
});
