import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useTheme } from '@/components/theme';
import '@/lib/notifications';
import { initNfc } from '@/lib/nfc';

export default function RootLayout() {
  const t = useTheme();

  useEffect(() => {
    initNfc();
    // Tapping a reminder opens the week view where the task can be checked off.
    const sub = Notifications.addNotificationResponseReceivedListener(() => {
      router.navigate('/week');
    });
    return () => sub.remove();
  }, []);

  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.card },
          headerTintColor: t.text,
          contentStyle: { backgroundColor: t.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="task/[id]" options={{ title: 'Task', presentation: 'modal' }} />
        <Stack.Screen name="workout/[id]" options={{ title: 'Workout' }} />
        <Stack.Screen name="session/[id]" options={{ title: 'Session', gestureEnabled: false }} />
        <Stack.Screen name="exercise/[name]" options={{ title: 'Exercise' }} />
        <Stack.Screen name="food-add" options={{ title: 'Add food', presentation: 'modal' }} />
      </Stack>
    </>
  );
}
