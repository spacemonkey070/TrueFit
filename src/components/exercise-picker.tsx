import { useState } from 'react';
import { FlatList, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CustomExerciseEditor } from '@/components/custom-exercise-editor';
import { MusclePicture } from '@/components/muscle-picture';
import { ThemedText } from '@/components/themed-text';
import { Button, Field } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { EXERCISES, findExercise, searchExercises, type ExerciseInfo, type Muscle } from '@/lib/exercises';
import { useWorkouts } from '@/lib/store';

type Props = {
  visible: boolean;
  /** Names from the user's history, so custom exercises can be picked again. */
  usedNames: string[];
  onPick: (name: string) => void;
  onClose: () => void;
};

export function ExercisePicker({ visible, usedNames, onPick, onClose }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { customExercises, saveCustomExercise } = useWorkouts();
  const [query, setQuery] = useState('');
  /** The custom exercise whose muscles are being chosen. `pick`: also add it to the workout on save. */
  const [editing, setEditing] = useState<{ exercise: ExerciseInfo; pick: boolean } | null>(null);

  // Custom exercises logged before muscles could be chosen.
  const withoutMuscles: ExerciseInfo[] = usedNames
    .filter((n) => !findExercise(n, customExercises))
    .map((name) => ({ name, primary: [], secondary: [] }));
  const custom = [...withoutMuscles, ...customExercises];
  const results = searchExercises([...custom, ...EXERCISES], query);
  const typed = query.trim();

  const pick = (name: string) => {
    onPick(name);
    setQuery('');
    setEditing(null);
  };
  const close = () => {
    onClose();
    setQuery('');
    setEditing(null);
  };

  const saveCustom = (exercise: ExerciseInfo) => {
    saveCustomExercise(exercise);
    if (editing?.pick) pick(exercise.name);
    else setEditing(null);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      // Android's back button returns to the list. On iOS this is a swipe that already closed the sheet.
      onRequestClose={Platform.OS === 'android' && editing ? () => setEditing(null) : close}>
      <View
        style={[
          styles.container,
          {
            backgroundColor: theme.background,
            paddingTop: Platform.OS === 'ios' ? Spacing.three : insets.top + Spacing.three,
          },
        ]}>
        {editing ? (
          <CustomExerciseEditor exercise={editing.exercise} onSave={saveCustom} onBack={() => setEditing(null)} />
        ) : (
          <>
            <View style={styles.header}>
              <ThemedText type="smallBold" style={styles.title}>
                Add exercise
              </ThemedText>
              <Button variant="text" label="Cancel" onPress={close} />
            </View>

            <Field
              autoFocus
              placeholder="Search exercises or muscles (e.g. chest)"
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              clearButtonMode="while-editing"
              returnKeyType="search"
              style={{ backgroundColor: theme.backgroundElement }}
            />

            <FlatList
              data={results}
              keyExtractor={(e) => e.name}
              numColumns={2}
              initialNumToRender={4}
              maxToRenderPerBatch={4}
              windowSize={5}
              columnWrapperStyle={styles.columns}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              contentContainerStyle={{ gap: Spacing.two, paddingBottom: insets.bottom + Spacing.four }}
              ListHeaderComponent={
                typed && !findExercise(typed, custom) ? (
                  <CustomRow
                    title={`Add "${typed}"`}
                    onPress={() => setEditing({ exercise: { name: typed, primary: [], secondary: [] }, pick: true })}
                  />
                ) : undefined
              }
              renderItem={({ item }) => (
                <Tile
                  exercise={item}
                  onPress={() =>
                    withoutMuscles.includes(item) ? setEditing({ exercise: item, pick: true }) : pick(item.name)
                  }
                  onEdit={custom.includes(item) ? () => setEditing({ exercise: item, pick: false }) : undefined}
                />
              )}
            />
          </>
        )}
      </View>
    </Modal>
  );
}

function describe(e: ExerciseInfo) {
  return [e.primary.join(', '), e.secondary.join(', ')].filter(Boolean).join('  ·  ') || 'Custom exercise';
}

type TileProps = { exercise: ExerciseInfo; onPress: () => void; onEdit?: () => void };

function Tile({ exercise, onPress, onEdit }: TileProps) {
  const theme = useTheme();
  return (
    <View style={styles.tileSlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${exercise.name}. ${describe(exercise)}`}
        onPress={onPress}
        style={({ pressed }) => [styles.tile, { backgroundColor: theme.backgroundElement, opacity: pressed ? 0.5 : 1 }]}>
        <MusclePicture primary={exercise.primary} secondary={exercise.secondary} />
        <ThemedText type="smallBold" style={styles.tileName}>
          {exercise.name}
        </ThemedText>
      </Pressable>
      {onEdit && <Button variant="text" label="Edit" onPress={onEdit} style={styles.edit} />}
    </View>
  );
}

function CustomRow({ title, onPress }: { title: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: theme.backgroundSelected, opacity: pressed ? 0.5 : 1 }]}>
      <ThemedText style={{ color: theme.accent }}>{title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Choose the muscles it works
      </ThemedText>
    </Pressable>
  );
}

/** Primary muscles as solid tags, secondary as faded ones. */
export function MuscleTags({ primary, secondary }: { primary: Muscle[]; secondary: Muscle[] }) {
  const theme = useTheme();
  return (
    <View style={styles.tags}>
      {primary.map((m) => (
        <View key={m} style={[styles.tag, { backgroundColor: theme.accent }]}>
          <ThemedText type="small" style={{ color: theme.onAccent }}>
            {m}
          </ThemedText>
        </View>
      ))}
      {secondary.map((m) => (
        <View key={m} style={[styles.tag, { backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="small" themeColor="textSecondary">
            {m}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: Spacing.three, gap: Spacing.three },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 17 },
  row: { paddingVertical: Spacing.two + 2, borderBottomWidth: StyleSheet.hairlineWidth, gap: 2 },
  columns: { gap: Spacing.two },
  // maxWidth keeps a lone last tile from filling the row.
  tileSlot: { flex: 1, maxWidth: '50%' },
  edit: { position: 'absolute', top: 0, right: Spacing.one },
  tile: { flex: 1, borderRadius: 16, padding: Spacing.two + 2, gap: Spacing.two },
  // Pinned to the bottom left, also when a neighbor's name wraps to two lines.
  tileName: { marginTop: 'auto' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one + 2 },
  tag: { borderRadius: 999, paddingVertical: 2, paddingHorizontal: Spacing.two + 2 },
});
