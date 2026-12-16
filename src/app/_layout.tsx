import { DefaultTheme, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import AppTabs from '@/components/app-tabs';
import { WorkoutsProvider } from '@/lib/store';

export default function RootLayout() {
  return (
    <ThemeProvider value={DefaultTheme}>
      <StatusBar style="dark" />
      <WorkoutsProvider>
        <AppTabs />
      </WorkoutsProvider>
    </ThemeProvider>
  );
}
