import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Alert, Switch, View } from 'react-native';

import { useTheme } from '@/components/theme';
import { Body, Button, Card, Chip, Empty, Field, H2, ListItem, Row, Screen } from '@/components/ui';
import {
  clearGoogleToken,
  getGoogleToken,
  GOOGLE_SCOPES,
  googleClientIds,
  googleConfigured,
  saveGoogleToken,
  syncTasksToGoogle,
} from '@/lib/calendar';
import { getApiKey, setApiKey } from '@/lib/foodVision';
import { NfcUnavailableError, scanToken } from '@/lib/nfc';
import { scheduleTaskReminders } from '@/lib/notifications';
import { useStore } from '@/lib/store';

WebBrowser.maybeCompleteAuthSession();

export default function SettingsScreen() {
  const t = useTheme();
  const profile = useStore((s) => s.profile);
  const updateProfile = useStore((s) => s.updateProfile);
  const tokens = useStore((s) => s.tokens);

  return (
    <Screen>
      <ProfileCard />
      <TokensCard />
      <CalendarCard />
      <ApiKeyCard />
      <Card>
        <H2>Reminders</H2>
        <Body muted>Reminders are set per task. If you changed phones or denied permission earlier, reschedule them here.</Body>
        <Button
          title="Reschedule all reminders"
          variant="secondary"
          style={{ marginTop: 12 }}
          onPress={async () => {
            const { tasks, patchTask } = useStore.getState();
            for (const task of tasks) patchTask(task.id, { notificationIds: await scheduleTaskReminders(task) });
            Alert.alert('Done', `Rescheduled reminders for ${tasks.length} task(s).`);
          }}
        />
      </Card>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <H2>Allow check-off without NFC</H2>
            <Body muted>For phones with no NFC reader. Leaving this off keeps you honest.</Body>
          </View>
          <Switch
            value={profile.allowManualCheckoff}
            onValueChange={(v) => updateProfile({ allowManualCheckoff: v })}
            trackColor={{ true: t.primary }}
          />
        </Row>
        {tokens.length === 0 && !profile.allowManualCheckoff ? (
          <Body muted style={{ marginTop: 8 }}>Register a token above to start checking off tasks.</Body>
        ) : null}
      </Card>
    </Screen>
  );
}

function ProfileCard() {
  const profile = useStore((s) => s.profile);
  const updateProfile = useStore((s) => s.updateProfile);
  const imperial = profile.units === 'imperial';

  const totalIn = profile.heightCm ? profile.heightCm / 2.54 : 0;
  const [name, setName] = useState(profile.name);
  const [ft, setFt] = useState(totalIn ? String(Math.floor(totalIn / 12)) : '');
  const [inch, setInch] = useState(totalIn ? String(Math.round(totalIn % 12)) : '');
  const [cm, setCm] = useState(profile.heightCm ? String(Math.round(profile.heightCm)) : '');
  const [goal, setGoal] = useState(String(profile.calorieGoal));

  const save = () => {
    const heightCm = imperial
      ? (Number(ft) * 12 + Number(inch || 0)) * 2.54 || null
      : Number(cm) || null;
    const g = Math.round(Number(goal));
    updateProfile({ name: name.trim(), heightCm, calorieGoal: g > 0 ? g : profile.calorieGoal });
    Alert.alert('Saved');
  };

  return (
    <Card>
      <H2>Profile</H2>
      <Field label="Name" value={name} onChangeText={setName} placeholder="Your name" />
      <Body muted style={{ marginBottom: 6 }}>Units</Body>
      <Row style={{ marginBottom: 12 }}>
        <Chip label="lb / ft" selected={imperial} onPress={() => updateProfile({ units: 'imperial' })} />
        <Chip label="kg / cm" selected={!imperial} onPress={() => updateProfile({ units: 'metric' })} />
      </Row>
      {imperial ? (
        <Row>
          <View style={{ flex: 1 }}>
            <Field label="Height (ft)" keyboardType="number-pad" value={ft} onChangeText={setFt} placeholder="5" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="(in)" keyboardType="number-pad" value={inch} onChangeText={setInch} placeholder="10" />
          </View>
        </Row>
      ) : (
        <Field label="Height (cm)" keyboardType="number-pad" value={cm} onChangeText={setCm} placeholder="178" />
      )}
      <Field label="Daily calorie goal" keyboardType="number-pad" value={goal} onChangeText={setGoal} />
      <Body muted style={{ marginBottom: 12 }}>
        Switching units converts all logged weights and workout sets.
      </Body>
      <Button title="Save profile" onPress={save} />
    </Card>
  );
}

function TokensCard() {
  const tokens = useStore((s) => s.tokens);
  const addToken = useStore((s) => s.addToken);
  const removeToken = useStore((s) => s.removeToken);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);

  const register = async () => {
    setBusy(true);
    try {
      const uid = await scanToken('Hold a new token near your phone to register it');
      if (!uid) return;
      const existing = tokens.find((x) => x.id === uid);
      addToken({
        id: uid,
        label: label.trim() || existing?.label || `Token ${tokens.length + 1}`,
        addedAt: new Date().toISOString(),
      });
      setLabel('');
      Alert.alert(existing ? 'Token renamed' : 'Token registered', `ID ${uid}`);
    } catch (e) {
      Alert.alert('NFC unavailable', e instanceof NfcUnavailableError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <H2>NFC tokens</H2>
      <Body muted style={{ marginBottom: 12 }}>
        Stick tokens where tasks happen (gym bag, kitchen, yoga mat). Scanning one is how you check a task off.
      </Body>
      {tokens.length === 0 ? <Empty>No tokens registered.</Empty> : null}
      {tokens.map((tk) => (
        <ListItem
          key={tk.id}
          title={tk.label}
          subtitle={tk.id}
          onLongPress={() =>
            Alert.alert('Remove token?', tk.label, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Remove', style: 'destructive', onPress: () => removeToken(tk.id) },
            ])
          }
        />
      ))}
      <View style={{ marginTop: 12 }}>
        <Field label="Label for new token" value={label} onChangeText={setLabel} placeholder="e.g. Gym bag" />
        <Button title="Scan to register token" onPress={register} loading={busy} />
      </View>
    </Card>
  );
}

function CalendarCard() {
  const [connected, setConnected] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [request, response, promptAsync] = Google.useAuthRequest({
    ...googleClientIds,
    scopes: GOOGLE_SCOPES,
  });

  useEffect(() => {
    getGoogleToken().then((tk) => setConnected(!!tk));
  }, []);

  useEffect(() => {
    if (response?.type === 'success' && response.authentication?.accessToken) {
      saveGoogleToken(response.authentication.accessToken, response.authentication.expiresIn).then(() =>
        setConnected(true),
      );
    }
  }, [response]);

  const sync = async () => {
    const token = await getGoogleToken();
    if (!token) {
      setConnected(false);
      Alert.alert('Reconnect needed', 'Your Google session expired. Tap Connect again.');
      return;
    }
    setSyncing(true);
    try {
      const { tasks, pendingCalendarDeletes, patchTask, clearPendingCalendarDeletes } = useStore.getState();
      const res = await syncTasksToGoogle(token, tasks, pendingCalendarDeletes);
      for (const [taskId, eventId] of Object.entries(res.eventIds)) patchTask(taskId, { calendarEventId: eventId });
      clearPendingCalendarDeletes(res.deletedEventIds);
      Alert.alert('Synced', `${res.created} added, ${res.updated} updated, ${res.deleted} removed.`);
    } catch (e) {
      Alert.alert('Sync failed', (e as Error).message);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Card>
      <H2>Google Calendar</H2>
      {!googleConfigured ? (
        <Body muted>
          Not configured. Add your Google OAuth client IDs to a .env file (see .env.example and the README) and rebuild.
        </Body>
      ) : (
        <>
          <Body muted style={{ marginBottom: 12 }}>
            Adds each task to your primary calendar as a weekly repeating event. Tap Sync after changing tasks.
          </Body>
          {connected ? (
            <Row>
              <Button title="Sync now" onPress={sync} loading={syncing} style={{ flex: 1 }} />
              <Button
                title="Disconnect"
                variant="secondary"
                onPress={async () => {
                  await clearGoogleToken();
                  setConnected(false);
                }}
              />
            </Row>
          ) : (
            <Button title="Connect Google Calendar" disabled={!request} onPress={() => promptAsync()} />
          )}
        </>
      )}
    </Card>
  );
}

function ApiKeyCard() {
  const [hasKey, setHasKey] = useState(false);
  const [key, setKey] = useState('');

  useEffect(() => {
    getApiKey().then((k) => setHasKey(!!k));
  }, []);

  return (
    <Card>
      <H2>Photo calorie estimates</H2>
      <Body muted style={{ marginBottom: 12 }}>
        Meal photos are sent to Claude (Anthropic) to estimate calories. Your API key stays in this phone's secure storage.
      </Body>
      {hasKey ? (
        <Row>
          <Body style={{ flex: 1 }}>API key saved ✓</Body>
          <Button
            small
            variant="secondary"
            title="Remove"
            onPress={async () => {
              await setApiKey(null);
              setHasKey(false);
            }}
          />
        </Row>
      ) : (
        <>
          <Field
            label="Anthropic API key"
            value={key}
            onChangeText={setKey}
            placeholder="sk-ant-..."
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
          />
          <Button
            title="Save key"
            disabled={!key.trim()}
            onPress={async () => {
              await setApiKey(key);
              setKey('');
              setHasKey(true);
            }}
          />
        </>
      )}
    </Card>
  );
}
