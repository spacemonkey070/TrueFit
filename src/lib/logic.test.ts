// Run: npm test (Node's built-in runner with TypeScript type stripping).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { exerciseRecords } from './records.ts';
import { formatHeight, fromDisplayWeight, parsePositive, parseTime, toDisplayWeight } from './units.ts';

test('lb/kg conversion round-trips', () => {
  assert.equal(toDisplayWeight(100, 'lb'), 220.5);
  assert.equal(toDisplayWeight(100, 'kg'), 100);
  assert.equal(toDisplayWeight(fromDisplayWeight(225, 'lb'), 'lb'), 225);
  assert.equal(formatHeight(177.8, 'lb'), `5'10"`);
});

test('input parsing', () => {
  assert.equal(parsePositive('72,5'), 72.5);
  assert.equal(parsePositive('-3'), null);
  assert.equal(parsePositive('abc'), null);
  assert.equal(parseTime('7:5'), '07:05');
  assert.equal(parseTime('24:00'), null);
});

test('records: max weight per rep count, smallest reps first', () => {
  const sets = [
    { exercise: 'Bench', weightKg: 100, reps: 5 },
    { exercise: 'Bench', weightKg: 110, reps: 3 },
    { exercise: 'Bench', weightKg: 105, reps: 3 },
    { exercise: 'Bench', weightKg: 0, reps: 1 }, // ignored: no weight
  ];
  const [bench] = exerciseRecords([{ id: '1', workoutId: 'w', date: '2026-11-27', sets }]);
  assert.deepEqual(bench.repMaxes, [
    { reps: 3, weightKg: 110 },
    { reps: 5, weightKg: 100 },
  ]);
});
