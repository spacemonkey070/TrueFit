import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { useTheme } from '@/components/theme';
import { Body, Button, Card, Empty, H2, ListItem, ProgressBar, Row, Screen, Stat } from '@/components/ui';
import { addDays, shortDate, toDateKey, WEEKDAY_SHORT } from '@/lib/date';
import { useStore } from '@/lib/store';

export default function CaloriesScreen() {
  const t = useTheme();
  const foods = useStore((s) => s.foods);
  const goal = useStore((s) => s.profile.calorieGoal);
  const removeFood = useStore((s) => s.removeFood);
  const [offset, setOffset] = useState(0);

  const date = addDays(new Date(), offset);
  const key = toDateKey(date);
  const dayFoods = foods.filter((f) => f.date === key).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const sum = (k: 'calories' | 'proteinG' | 'carbsG' | 'fatG') =>
    Math.round(dayFoods.reduce((n, f) => n + (f[k] ?? 0), 0));

  const last7 = Array.from({ length: 7 }, (_, i) => addDays(date, i - 6)).map((d) => {
    const k = toDateKey(d);
    return { d, kcal: foods.filter((f) => f.date === k).reduce((n, f) => n + f.calories, 0) };
  });
  const maxBar = Math.max(goal, ...last7.map((x) => x.kcal));

  const add = (mode: 'photo' | 'manual') =>
    router.push({ pathname: '/food-add', params: { mode, date: key } });

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Button small variant="secondary" title="‹" onPress={() => setOffset((o) => o - 1)} />
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>
          {offset === 0 ? 'Today' : offset === -1 ? 'Yesterday' : date.toLocaleDateString()}
        </Text>
        <Button small variant="secondary" title="›" disabled={offset >= 0} onPress={() => setOffset((o) => o + 1)} />
      </Row>

      <Card>
        <Row style={{ alignItems: 'baseline' }}>
          <Text style={{ color: t.text, fontSize: 36, fontWeight: '800' }}>{sum('calories')}</Text>
          <Body muted>/ {goal} kcal</Body>
        </Row>
        <ProgressBar value={sum('calories')} max={goal} />
        <Row style={{ marginTop: 14 }}>
          <Stat label="Protein" value={`${sum('proteinG')} g`} />
          <Stat label="Carbs" value={`${sum('carbsG')} g`} />
          <Stat label="Fat" value={`${sum('fatG')} g`} />
        </Row>
      </Card>

      <Row>
        <Button title="📷  Snap a meal" onPress={() => add('photo')} style={{ flex: 1 }} />
        <Button title="Manual entry" variant="secondary" onPress={() => add('manual')} style={{ flex: 1 }} />
      </Row>

      <Card>
        <H2>Food log</H2>
        {dayFoods.length === 0 ? <Empty>Nothing logged for this day.</Empty> : null}
        {dayFoods.map((f) => (
          <ListItem
            key={f.id}
            title={f.name}
            subtitle={[
              f.source === 'photo' ? 'photo estimate' : null,
              f.proteinG != null ? `P ${Math.round(f.proteinG)}g` : null,
              f.carbsG != null ? `C ${Math.round(f.carbsG)}g` : null,
              f.fatG != null ? `F ${Math.round(f.fatG)}g` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
            right={<Text style={{ color: t.text, fontWeight: '700' }}>{f.calories} kcal</Text>}
            onLongPress={() =>
              Alert.alert('Delete entry?', f.name, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => removeFood(f.id) },
              ])
            }
          />
        ))}
        {dayFoods.length ? <Body muted style={{ marginTop: 8 }}>Long-press an entry to delete it.</Body> : null}
      </Card>

      <Card>
        <H2>Last 7 days</H2>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 8 }}>
          {last7.map(({ d, kcal }) => (
            <View key={toDateKey(d)} style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ color: t.muted, fontSize: 10 }}>{kcal || ''}</Text>
              <View
                style={{
                  width: '100%',
                  height: Math.max(2, (kcal / maxBar) * 90),
                  borderRadius: 4,
                  backgroundColor: kcal > goal ? t.warn : t.primary,
                }}
              />
              <Text style={{ color: t.muted, fontSize: 11, marginTop: 4 }}>{WEEKDAY_SHORT[d.getDay()]}</Text>
            </View>
          ))}
        </View>
        <Body muted style={{ marginTop: 8 }}>
          {shortDate(last7[0].d)} – {shortDate(last7[6].d)} · avg{' '}
          {Math.round(last7.reduce((n, x) => n + x.kcal, 0) / 7)} kcal/day
        </Body>
      </Card>
    </Screen>
  );
}
