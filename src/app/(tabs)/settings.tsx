import type { Calendar } from 'expo-calendar/legacy';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Button, Card, Chip, Field, Screen, styles } from '@/components/kit';
import { ThemedText } from '@/components/themed-text';
import { isGoogle, syncTasksToCalendar, writableCalendars } from '@/lib/calendar';
import { rescheduleReminders } from '@/lib/notifications';
import { useStore } from '@/lib/store';
import { formatWeight } from '@/lib/units';

export default function SettingsScreen() {
  const { state, update } = useStore();
  const [calendars, setCalendars] = useState<Calendar[]>();
  const [syncing, setSyncing] = useState(false);
  const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

  const loadCalendars = () => writableCalendars().then(setCalendars).catch((e) => Alert.alert('Calendar', errorText(e)));

  const sync = async () => {
    if (!state.calendarId) return;
    setSyncing(true);
    try {
      const ids = await syncTasksToCalendar(state.calendarId, state.tasks, state.calendarEventIds);
      update((s) => ({ ...s, calendarEventIds: ids }));
      Alert.alert('Synced', `${ids.length} recurring events written to your calendar.`);
    } catch (e) {
      Alert.alert('Sync failed', errorText(e));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Screen>
      <ThemedText type="subtitle">Settings</ThemedText>

      <Card title="Units">
        <View style={styles.row}>
          <Chip label="Pounds (lb)" selected={state.units === 'lb'} onPress={() => update((s) => ({ ...s, units: 'lb' }))} />
          <Chip label="Kilograms (kg)" selected={state.units === 'kg'} onPress={() => update((s) => ({ ...s, units: 'kg' }))} />
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          All saved weights convert automatically
          {state.weightKg ? `, e.g. your body weight is ${formatWeight(state.weightKg, state.units)}` : ''}.
        </ThemedText>
      </Card>

      <Card title="Food photo AI">
        <Field
          label="Claude API key"
          placeholder="sk-ant-…"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          value={state.apiKey}
          onChangeText={(apiKey) => update((s) => ({ ...s, apiKey: apiKey.trim() }))}
        />
        <ThemedText type="small" themeColor="textSecondary">
          Used only to estimate calories from food photos. Get one at console.anthropic.com. Stored on this device.
        </ThemedText>
      </Card>

      <Card title="Google Calendar">
        <ThemedText type="small" themeColor="textSecondary">
          Writes your schedule as weekly events to a calendar on this phone. Pick your Google calendar so it syncs to Google.
        </ThemedText>
        {calendars ? (
          <View style={styles.wrap}>
            {calendars.map((c) => (
              <Chip
                key={c.id}
                label={`${c.title}${isGoogle(c) ? ' (Google)' : ''}`}
                selected={state.calendarId === c.id}
                onPress={() => update((s) => ({ ...s, calendarId: c.id }))}
              />
            ))}
          </View>
        ) : (
          <Button kind="plain" label={state.calendarId ? 'Change calendar' : 'Choose calendar'} onPress={loadCalendars} />
        )}
        <Button label={syncing ? 'Syncing…' : 'Sync schedule now'} disabled={!state.calendarId || syncing} onPress={sync} />
      </Card>

      <Card title="Notifications">
        <ThemedText type="small" themeColor="textSecondary">
          Reminders are set automatically when you save a schedule item.
        </ThemedText>
        <Button
          kind="plain"
          label="Re-schedule all reminders"
          onPress={() =>
            rescheduleReminders(state.tasks)
              .then((ok) => Alert.alert(ok ? 'Reminders scheduled' : 'Notifications are turned off for TrueFit'))
              .catch((e) => Alert.alert('Failed', errorText(e)))
          }
        />
      </Card>
    </Screen>
  );
}
