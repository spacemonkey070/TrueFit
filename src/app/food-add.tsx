import Ionicons from '@expo/vector-icons/Ionicons';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Pressable, View } from 'react-native';

import { useTheme } from '@/components/theme';
import { Body, Button, Card, Chip, Field, H2, Row, Screen } from '@/components/ui';
import { toDateKey } from '@/lib/date';
import { estimateFoodFromPhoto, type FoodEstimate } from '@/lib/foodVision';
import { useStore } from '@/lib/store';

interface DraftItem {
  name: string;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  portion?: string;
}

const emptyItem = (): DraftItem => ({ name: '', calories: '', protein: '', carbs: '', fat: '' });
const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')) || 0);

export default function FoodAdd() {
  const t = useTheme();
  const params = useLocalSearchParams<{ mode?: string; date?: string }>();
  const date = params.date ?? toDateKey();
  const addFood = useStore((s) => s.addFood);

  const [mode, setMode] = useState<'photo' | 'manual'>(params.mode === 'photo' ? 'photo' : 'manual');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [hint, setHint] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [estimate, setEstimate] = useState<FoodEstimate | null>(null);
  const [items, setItems] = useState<DraftItem[]>([emptyItem()]);
  const base64Ref = useRef<string | null>(null);
  const autoOpened = useRef(false);

  const pick = async (source: 'camera' | 'library') => {
    const perm =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', `Allow ${source} access in Settings to add a meal photo.`);
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
    const res =
      source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0]) return;

    // Downscale before upload: faster, cheaper, and plenty of detail for food.
    const ctx = ImageManipulator.manipulate(res.assets[0].uri).resize({ width: 1024 });
    const img = await ctx.renderAsync();
    const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
    base64Ref.current = out.base64 ?? null;
    setPhotoUri(out.uri);
    setEstimate(null);
  };

  useEffect(() => {
    if (mode === 'photo' && !autoOpened.current) {
      autoOpened.current = true;
      pick('camera');
    }
  }, [mode]);

  const analyze = async () => {
    if (!base64Ref.current) return;
    setAnalyzing(true);
    try {
      const est = await estimateFoodFromPhoto(base64Ref.current, hint);
      setEstimate(est);
      if (est.items.length === 0) {
        Alert.alert('No food found', est.notes || 'Try another photo.');
        return;
      }
      setItems(
        est.items.map((i) => ({
          name: i.name,
          portion: i.portion,
          calories: String(Math.round(i.calories)),
          protein: String(Math.round(i.protein_g)),
          carbs: String(Math.round(i.carbs_g)),
          fat: String(Math.round(i.fat_g)),
        })),
      );
    } catch (e) {
      Alert.alert('Estimate failed', (e as Error).message);
    } finally {
      setAnalyzing(false);
    }
  };

  const update = (i: number, patch: Partial<DraftItem>) =>
    setItems((cur) => cur.map((it, j) => (j === i ? { ...it, ...patch } : it)));

  const total = items.reduce((n, i) => n + (Number(i.calories) || 0), 0);
  const showItems = mode === 'manual' || estimate !== null;

  const save = () => {
    const valid = items.filter((i) => i.name.trim() && Number(i.calories) >= 0 && i.calories.trim() !== '');
    if (valid.length === 0) return Alert.alert('Add a name and calories');
    for (const i of valid) {
      addFood({
        date,
        name: i.portion ? `${i.name.trim()} (${i.portion})` : i.name.trim(),
        calories: Math.round(Number(i.calories)),
        proteinG: num(i.protein),
        carbsG: num(i.carbs),
        fatG: num(i.fat),
        source: estimate ? 'photo' : 'manual',
      });
    }
    router.back();
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: date === toDateKey() ? 'Add food' : `Add food · ${date}` }} />
      <Row>
        <Chip label="📷 Photo" selected={mode === 'photo'} onPress={() => setMode('photo')} />
        <Chip label="✏️ Manual" selected={mode === 'manual'} onPress={() => setMode('manual')} />
      </Row>

      {mode === 'photo' ? (
        <Card>
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 12 }} resizeMode="cover" />
          ) : (
            <View
              style={{
                aspectRatio: 4 / 3,
                borderRadius: 12,
                backgroundColor: t.chip,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="camera-outline" size={48} color={t.muted} />
            </View>
          )}
          <Row style={{ marginTop: 12 }}>
            <Button title="Take photo" variant="secondary" onPress={() => pick('camera')} style={{ flex: 1 }} />
            <Button title="Choose…" variant="secondary" onPress={() => pick('library')} style={{ flex: 1 }} />
          </Row>
          {photoUri ? (
            <View style={{ marginTop: 12 }}>
              <Field
                label="Anything the photo can't show? (optional)"
                value={hint}
                onChangeText={setHint}
                placeholder="e.g. cooked in butter, large portion, diet soda"
              />
              <Button title={estimate ? 'Re-estimate' : 'Estimate calories'} onPress={analyze} loading={analyzing} />
            </View>
          ) : null}
          {estimate ? (
            <Body muted style={{ marginTop: 10 }}>
              Confidence: {estimate.confidence}. {estimate.notes} Review and adjust below before saving.
            </Body>
          ) : null}
        </Card>
      ) : null}

      {showItems ? (
        <Card>
          <H2>{estimate ? 'Estimated items' : 'Food'}</H2>
          {items.map((it, i) => (
            <View key={i} style={{ borderBottomWidth: 0.5, borderColor: t.border, paddingBottom: 6, marginBottom: 10 }}>
              <Row>
                <View style={{ flex: 1 }}>
                  <Field
                    label={it.portion ? `Item · ${it.portion}` : 'Item'}
                    value={it.name}
                    onChangeText={(v) => update(i, { name: v })}
                    placeholder="e.g. Chicken burrito"
                  />
                </View>
                {items.length > 1 ? (
                  <Pressable onPress={() => setItems((c) => c.filter((_, j) => j !== i))} hitSlop={8}>
                    <Ionicons name="trash-outline" size={20} color={t.danger} />
                  </Pressable>
                ) : null}
              </Row>
              <Row>
                <View style={{ flex: 1.3 }}>
                  <Field label="kcal" value={it.calories} onChangeText={(v) => update(i, { calories: v })} keyboardType="number-pad" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Protein g" value={it.protein} onChangeText={(v) => update(i, { protein: v })} keyboardType="decimal-pad" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Carbs g" value={it.carbs} onChangeText={(v) => update(i, { carbs: v })} keyboardType="decimal-pad" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Fat g" value={it.fat} onChangeText={(v) => update(i, { fat: v })} keyboardType="decimal-pad" />
                </View>
              </Row>
            </View>
          ))}
          <Button small variant="ghost" title="+ Add item" onPress={() => setItems((c) => [...c, emptyItem()])} />
          <Body style={{ marginTop: 8, fontWeight: '700' }}>Total: {total} kcal</Body>
        </Card>
      ) : null}

      {showItems ? <Button title="Save to log" onPress={save} /> : null}
    </Screen>
  );
}
