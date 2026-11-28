import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';

import { Button, Card, Field, Screen, styles } from '@/components/kit';
import { ThemedText } from '@/components/themed-text';
import { estimateCaloriesFromPhoto } from '@/lib/food-vision';
import { dateKey, newId, useStore } from '@/lib/store';
import { parsePositive } from '@/lib/units';

export default function FoodAddScreen() {
  const params = useLocalSearchParams<{ date?: string; photo?: string }>();
  const { state, update } = useStore();
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [photo, setPhoto] = useState<string>();
  const [busy, setBusy] = useState(false);

  const snap = async (source: 'camera' | 'library') => {
    if (!state.apiKey) return Alert.alert('Add your Claude API key in Settings to estimate calories from photos.');
    const perm =
      source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert('Permission needed', 'Allow access in your phone settings.');
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5, base64: true };
    const result = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    const asset = result.assets?.[0];
    if (result.canceled || !asset?.base64) return;
    setPhoto(asset.uri);
    setBusy(true);
    try {
      const est = await estimateCaloriesFromPhoto(state.apiKey, asset.base64);
      setName(est.name);
      setCalories(String(est.calories));
    } catch (e) {
      Alert.alert('Could not estimate', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (params.photo) snap('camera');
    // Only auto-open the camera once, when arriving from "Snap food".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = () => {
    const kcal = parsePositive(calories);
    if (!name.trim() || !kcal) return Alert.alert('Enter a name and a calorie amount');
    update((s) => ({
      ...s,
      foods: [...s.foods, { id: newId(), date: params.date ?? dateKey(), name: name.trim(), calories: Math.round(kcal) }],
    }));
    router.back();
  };

  return (
    <Screen>
      <Card title="Photo estimate">
        {photo && <Image source={{ uri: photo }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 12 }} contentFit="cover" />}
        {busy ? (
          <View style={styles.row}>
            <ActivityIndicator />
            <ThemedText themeColor="textSecondary">Estimating calories…</ThemedText>
          </View>
        ) : (
          <View style={styles.row}>
            <Button label="Take photo" style={{ flex: 1 }} onPress={() => snap('camera')} />
            <Button kind="plain" label="From library" style={{ flex: 1 }} onPress={() => snap('library')} />
          </View>
        )}
        <ThemedText type="small" themeColor="textSecondary">
          Estimates are approximate. Check them before saving.
        </ThemedText>
      </Card>

      <Card title="Details">
        <Field label="Food" placeholder="e.g. Chicken burrito" value={name} onChangeText={setName} />
        <Field label="Calories (kcal)" keyboardType="number-pad" value={calories} onChangeText={setCalories} />
      </Card>
      <Button label="Save" disabled={busy} onPress={save} />
    </Screen>
  );
}
