import { useColorScheme } from 'react-native';

const light = {
  bg: '#f4f5f7',
  card: '#ffffff',
  text: '#111827',
  muted: '#6b7280',
  border: '#e5e7eb',
  primary: '#16a34a',
  primaryText: '#ffffff',
  danger: '#dc2626',
  chip: '#eef2f6',
  success: '#16a34a',
  warn: '#d97706',
};

const dark: typeof light = {
  bg: '#0b0f14',
  card: '#151b23',
  text: '#f3f4f6',
  muted: '#9ca3af',
  border: '#263040',
  primary: '#22c55e',
  primaryText: '#04130a',
  danger: '#f87171',
  chip: '#1f2833',
  success: '#22c55e',
  warn: '#fbbf24',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
