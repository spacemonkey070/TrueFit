import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Body, { type Slug } from 'react-native-body-highlighter';

import { useTheme } from '@/hooks/use-theme';
import type { Muscle } from '@/lib/exercises';

/** Where each muscle is drawn on the front and back of the body. */
const SHAPES: Record<Muscle, { front?: Slug; back?: Slug }> = {
  Chest: { front: 'chest' },
  'Upper Chest': { front: 'chest' },
  Lats: { back: 'upper-back' },
  'Upper Back': { back: 'upper-back' },
  Traps: { front: 'trapezius', back: 'trapezius' },
  'Lower Back': { back: 'lower-back' },
  'Front Delts': { front: 'deltoids' },
  'Side Delts': { front: 'deltoids', back: 'deltoids' },
  'Rear Delts': { back: 'deltoids' },
  Biceps: { front: 'biceps' },
  Triceps: { front: 'triceps', back: 'triceps' },
  Forearms: { front: 'forearm', back: 'forearm' },
  Quads: { front: 'quadriceps' },
  Hamstrings: { back: 'hamstring' },
  Glutes: { back: 'gluteal' },
  Calves: { front: 'calves', back: 'calves' },
  Adductors: { front: 'adductors', back: 'adductors' },
  Abs: { front: 'abs' },
  Obliques: { front: 'obliques' },
  // The drawing has no hip flexor shape.
  'Hip Flexors': {},
};

type Props = { primary: Muscle[]; secondary: Muscle[] };

/** Front and back body: primary muscles in red, secondary in light red. Memoized because the drawing is heavy. */
export const MusclePicture = memo(function MusclePicture({ primary, secondary }: Props) {
  const theme = useTheme();

  const parts = (side: 'front' | 'back') =>
    // Primary goes last: the drawing keeps the last color given for a shape.
    [
      ...secondary.map((m) => ({ slug: SHAPES[m][side], color: theme.muscleLight })),
      ...primary.map((m) => ({ slug: SHAPES[m][side], color: theme.muscle })),
    ];

  return (
    // The drawing handles taps itself, so pointerEvents lets them reach the parent instead.
    <View style={styles.row} pointerEvents="none">
      {(['front', 'back'] as const).map((side) => (
        <Body key={side} side={side} data={parts(side)} scale={0.34} defaultFill={theme.body} border="none" />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center' },
});
