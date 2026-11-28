import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { StoreProvider } from '@/lib/store';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <StoreProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="task" options={{ presentation: 'modal', title: 'Schedule item' }} />
          <Stack.Screen name="workout" options={{ presentation: 'modal', title: 'Workout' }} />
          <Stack.Screen name="food-add" options={{ presentation: 'modal', title: 'Add food' }} />
          <Stack.Screen name="session" options={{ title: 'Workout session' }} />
        </Stack>
      </ThemeProvider>
    </StoreProvider>
  );
}
