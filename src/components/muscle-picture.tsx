import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Body, { type Slug } from 'react-native-body-highlighter';

import { useTheme } from '@/hooks/use-theme';
import type { Muscle } from '@/lib/exercises';

type Area = 'upper' | 'legs' | 'core';

/** The part of the 724-wide body drawing each area shows, and the shapes left out of it. */
const CROPS: Record<Area, { x: number; y: number; width: number; height: number; hidden: Slug[] }> = {
  upper: { x: 107, y: 88, width: 510, height: 606, hidden: ['hands', 'quadriceps', 'adductors', 'gluteal'] },
  legs: { x: 212, y: 612, width: 300, height: 736, hidden: ['hands', 'forearm', 'abs', 'obliques', 'lower-back'] },
  core: {
    x: 227,
    y: 410,
    width: 270,
    height: 320,
    hidden: ['hands', 'forearm', 'biceps', 'triceps', 'chest', 'quadriceps', 'adductors'],
  },
};

/** Each muscle's area, and where it is drawn on the front and back of the body. */
const SHAPES: Record<Muscle, { area: Area; front?: Slug; back?: Slug }> = {
  Chest: { area: 'upper', front: 'chest' },
  'Upper Chest': { area: 'upper', front: 'chest' },
  Lats: { area: 'upper', back: 'upper-back' },
  'Upper Back': { area: 'upper', back: 'upper-back' },
  Traps: { area: 'upper', front: 'trapezius', back: 'trapezius' },
  'Lower Back': { area: 'core', back: 'lower-back' },
  'Front Delts': { area: 'upper', front: 'deltoids' },
  'Side Delts': { area: 'upper', front: 'deltoids', back: 'deltoids' },
  'Rear Delts': { area: 'upper', back: 'deltoids' },
  Biceps: { area: 'upper', front: 'biceps' },
  Triceps: { area: 'upper', front: 'triceps', back: 'triceps' },
  Forearms: { area: 'upper', front: 'forearm', back: 'forearm' },
  Quads: { area: 'legs', front: 'quadriceps' },
  Hamstrings: { area: 'legs', back: 'hamstring' },
  Glutes: { area: 'legs', back: 'gluteal' },
  Calves: { area: 'legs', front: 'calves', back: 'calves' },
  Adductors: { area: 'legs', front: 'adductors', back: 'adductors' },
  Abs: { area: 'core', front: 'abs' },
  Obliques: { area: 'core', front: 'obliques' },
  // The drawing has no hip flexor shape.
  'Hip Flexors': { area: 'legs' },
};

/** Every shape in the drawing. Each has its own built-in dark color, which the package's defaultFill can't change. */
const ALL_SHAPES: Slug[] = [
  ...Object.values(SHAPES).flatMap((s) => [s.front, s.back].filter((slug) => slug !== undefined)),
  ...(['head', 'hair', 'neck', 'knees', 'tibialis', 'ankles', 'feet', 'hands'] as const),
];

/** The area most of the main muscles are in. On a tie, the first one listed wins. */
function areaFor(primary: Muscle[], secondary: Muscle[]): Area {
  const areas = (primary.length ? primary : secondary).map((m) => SHAPES[m].area);
  const count = (a: Area) => areas.filter((b) => b === a).length;
  return areas.reduce((best, a) => (count(a) > count(best) ? a : best), areas[0] ?? 'upper');
}

const BOX = { width: 68, height: 104 };

type Props = { primary: Muscle[]; secondary: Muscle[]; scale?: number };

/**
 * Front and back of the area worked: primary muscles in red, secondary in light red.
 * Memoized because the drawing is heavy.
 */
export const MusclePicture = memo(function MusclePicture({ primary, secondary, scale = 1 }: Props) {
  const theme = useTheme();
  const crop = CROPS[areaFor(primary, secondary)];
  const box = { width: BOX.width * scale, height: BOX.height * scale };
  const zoom = Math.min(box.width / crop.width, box.height / crop.height);

  const parts = (side: 'front' | 'back') =>
    // Primary goes last: the drawing keeps the last color given for a shape.
    [
      ...ALL_SHAPES.map((slug) => ({ slug, color: theme.body })),
      ...secondary.map((m) => ({ slug: SHAPES[m][side], color: theme.muscleLight })),
      ...primary.map((m) => ({ slug: SHAPES[m][side], color: theme.muscle })),
    ];

  return (
    // The drawing handles taps itself, so pointerEvents lets them reach the parent instead.
    <View style={styles.row} pointerEvents="none">
      {(['front', 'back'] as const).map((side) => (
        <View key={side} style={[styles.box, box]}>
          <View style={[styles.crop, { width: crop.width * zoom, height: crop.height * zoom }]}>
            <View style={[styles.body, { left: -crop.x * zoom, top: -crop.y * zoom }]}>
              <Body
                side={side}
                data={parts(side)}
                // The package draws the 724-wide body 200 points wide at scale 1.
                scale={(zoom * 724) / 200}
                hiddenParts={crop.hidden}
                border="none"
              />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 4 },
  box: { alignItems: 'center', justifyContent: 'center' },
  crop: { overflow: 'hidden' },
  body: { position: 'absolute' },
});
