import type { Units } from './types';

export const weightUnit = (u: Units) => (u === 'imperial' ? 'lb' : 'kg');

const KG_PER_LB = 0.45359237;

/** Converts a weight between unit systems. Kept unrounded so switching back and forth doesn't drift. */
export function convertWeight(value: number, from: Units, to: Units): number {
  if (from === to || !value) return value;
  return to === 'metric' ? value * KG_PER_LB : value / KG_PER_LB;
}

/** Display a stored weight: at most one decimal, no trailing ".0". */
export function formatWeight(value: number): string {
  const r = Math.round(value * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

export function formatHeight(cm: number | null, u: Units): string {
  if (!cm) return '—';
  if (u === 'metric') return `${Math.round(cm)} cm`;
  const totalIn = cm / 2.54;
  const ft = Math.floor(totalIn / 12);
  const inches = Math.round(totalIn - ft * 12);
  return inches === 12 ? `${ft + 1}' 0"` : `${ft}' ${inches}"`;
}

/** BMI from a body weight in the user's units. */
export function bmi(weight: number | undefined, heightCm: number | null, u: Units): number | null {
  if (!weight || !heightCm) return null;
  const kg = u === 'imperial' ? weight * 0.45359237 : weight;
  const m = heightCm / 100;
  return kg / (m * m);
}

export function bmiLabel(v: number): string {
  if (v < 18.5) return 'Underweight';
  if (v < 25) return 'Healthy';
  if (v < 30) return 'Overweight';
  return 'Obese';
}
