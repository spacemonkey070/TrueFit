import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { Button, Card, Screen, styles } from '@/components/kit';
import { ThemedText } from '@/components/themed-text';
import { dateKey, useStore } from '@/lib/store';

export default function FoodScreen() {
  const { state, update } = useStore();
  const [offset, setOffset] = useState(0); // days back from today
  const day = new Date();
  day.setDate(day.getDate() - offset);
  const key = dateKey(day);
  const entries = state.foods.filter((f) => f.date === key);
  const total = entries.reduce((sum, f) => sum + f.calories, 0);

  const remove = (id: string, name: string) =>
    Alert.alert(`Delete ${name}?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => update((s) => ({ ...s, foods: s.foods.filter((f) => f.id !== id) })) },
    ]);

  return (
    <Screen>
      <View style={styles.row}>
        <Button kind="plain" label="‹" onPress={() => setOffset(offset + 1)} />
        <ThemedText type="smallBold" style={{ flex: 1, textAlign: 'center' }}>
          {offset === 0 ? 'Today' : day.toLocaleDateString()}
        </ThemedText>
        <Button kind="plain" label="›" disabled={offset === 0} onPress={() => setOffset(offset - 1)} />
      </View>

      <Card title="Total">
        <ThemedText type="subtitle">
          {total}
          <ThemedText themeColor="textSecondary"> / {state.calorieGoal} kcal</ThemedText>
        </ThemedText>
      </Card>

      <View style={styles.row}>
        <Button label="📷  Snap food" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/food-add', params: { date: key, photo: '1' } })} />
        <Button kind="plain" label="Enter manually" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/food-add', params: { date: key } })} />
      </View>

      <Card title="Entries">
        {entries.length ? (
          entries.map((f) => (
            <Pressable key={f.id} style={styles.row} onLongPress={() => remove(f.id, f.name)} accessibilityHint="Long press to delete">
              <ThemedText style={{ flex: 1 }}>{f.name}</ThemedText>
              <ThemedText type="smallBold">{f.calories} kcal</ThemedText>
            </Pressable>
          ))
        ) : (
          <ThemedText themeColor="textSecondary">Nothing logged.</ThemedText>
        )}
        {entries.length > 0 && (
          <ThemedText type="small" themeColor="textSecondary">
            Long-press an entry to delete it.
          </ThemedText>
        )}
      </Card>
    </Screen>
  );
}
