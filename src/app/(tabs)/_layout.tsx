import { NativeTabs } from 'expo-router/native-tabs';

import { useTheme } from '@/hooks/use-theme';

const TABS = [
  { name: 'index', label: 'Health', sf: 'heart.fill', md: 'favorite' },
  { name: 'week', label: 'Week', sf: 'calendar', md: 'calendar_month' },
  { name: 'food', label: 'Calories', sf: 'fork.knife', md: 'restaurant' },
  { name: 'workouts', label: 'Workouts', sf: 'dumbbell.fill', md: 'fitness_center' },
  { name: 'settings', label: 'Settings', sf: 'gearshape.fill', md: 'settings' },
] as const;

export default function TabLayout() {
  const t = useTheme();
  return (
    <NativeTabs backgroundColor={t.background} indicatorColor={t.backgroundElement} labelStyle={{ selected: { color: t.text } }}>
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Label>{tab.label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
