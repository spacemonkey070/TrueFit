// All weights are stored in kg and heights in cm; these convert for display/input only.
export type Units = 'kg' | 'lb';

const LB_PER_KG = 2.2046226218;
const CM_PER_IN = 2.54;

const round1 = (n: number) => Math.round(n * 10) / 10;

export const toDisplayWeight = (kg: number, units: Units) => round1(units === 'lb' ? kg * LB_PER_KG : kg);
export const fromDisplayWeight = (value: number, units: Units) => (units === 'lb' ? value / LB_PER_KG : value);
export const formatWeight = (kg: number, units: Units) => `${toDisplayWeight(kg, units)} ${units}`;

// Imperial users enter height in inches; metric in cm.
export const toDisplayHeight = (cm: number, units: Units) => round1(units === 'lb' ? cm / CM_PER_IN : cm);
export const fromDisplayHeight = (value: number, units: Units) => (units === 'lb' ? value * CM_PER_IN : value);
export const heightUnit = (units: Units) => (units === 'lb' ? 'in' : 'cm');
export function formatHeight(cm: number, units: Units) {
  if (units === 'kg') return `${Math.round(cm)} cm`;
  const inches = Math.round(cm / CM_PER_IN);
  return `${Math.floor(inches / 12)}'${inches % 12}"`;
}

/** Normalises "7:5" / "07:05" to "07:05"; null if not a valid 24h time. */
export function parseTime(text: string) {
  const m = /^(\d{1,2}):(\d{1,2})$/.exec(text.trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return `${m[1].padStart(2, '0')}:${m[2].padStart(2, '0')}`;
}

/** Parses a user-typed positive number; returns null when invalid. */
export function parsePositive(text: string): number | null {
  const n = Number(text.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}
