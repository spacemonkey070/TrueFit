import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Field, Screen, styles } from '@/components/kit';
import { TaskRow } from '@/components/task-row';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { dateKey, useStore } from '@/lib/store';
import {
  formatHeight,
  formatWeight,
  fromDisplayHeight,
  fromDisplayWeight,
  heightUnit,
  parsePositive,
  toDisplayHeight,
  toDisplayWeight,
} from '@/lib/units';

export default function HealthScreen() {
  const t = useTheme();
  const { state, update } = useStore();
  const { units } = state;
  const [editing, setEditing] = useState(false);
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [goal, setGoal] = useState('');

  // Refill the form in the current units whenever it opens or units change.
  useEffect(() => {
    setWeight(state.weightKg ? String(toDisplayWeight(state.weightKg, units)) : '');
    setHeight(state.heightCm ? String(toDisplayHeight(state.heightCm, units)) : '');
    setGoal(String(state.calorieGoal));
  }, [editing, units, state.weightKg, state.heightCm, state.calorieGoal]);

  const save = () => {
    const w = parsePositive(weight);
    const h = parsePositive(height);
    const g = parsePositive(goal);
    update((s) => ({
      ...s,
      weightKg: w ? fromDisplayWeight(w, units) : s.weightKg,
      heightCm: h ? fromDisplayHeight(h, units) : s.heightCm,
      calorieGoal: g ? Math.round(g) : s.calorieGoal,
    }));
    setEditing(false);
  };

  const today = new Date();
  const eaten = state.foods.filter((f) => f.date === dateKey(today)).reduce((sum, f) => sum + f.calories, 0);
  const bmi = state.weightKg && state.heightCm ? state.weightKg / (state.heightCm / 100) ** 2 : undefined;
  const todaysTasks = state.tasks.filter((x) => x.days.includes(today.getDay())).sort((a, b) => a.time.localeCompare(b.time));
  const pct = Math.min(1, eaten / state.calorieGoal);

  return (
    <Screen>
      <ThemedText type="subtitle">Today</ThemedText>

      <Card title="Body" right={!editing && <Button kind="plain" label="Edit" onPress={() => setEditing(true)} />}>
        {editing ? (
          <>
            <Field label={`Weight (${units})`} keyboardType="decimal-pad" value={weight} onChangeText={setWeight} />
            <Field label={`Height (${heightUnit(units)})`} keyboardType="decimal-pad" value={height} onChangeText={setHeight} />
            <Field label="Daily calorie goal (kcal)" keyboardType="number-pad" value={goal} onChangeText={setGoal} />
            <View style={styles.row}>
              <Button kind="plain" label="Cancel" onPress={() => setEditing(false)} style={{ flex: 1 }} />
              <Button label="Save" onPress={save} style={{ flex: 1 }} />
            </View>
          </>
        ) : (
          <View style={styles.row}>
            <Stat label="Weight" value={state.weightKg ? formatWeight(state.weightKg, units) : '—'} />
            <Stat label="Height" value={state.heightCm ? formatHeight(state.heightCm, units) : '—'} />
            <Stat label="BMI" value={bmi ? bmi.toFixed(1) : '—'} />
          </View>
        )}
      </Card>

      <Card title="Calories" right={<Button kind="plain" label="Add" onPress={() => router.push('/food-add')} />}>
        <ThemedText type="subtitle">
          {eaten}
          <ThemedText themeColor="textSecondary"> / {state.calorieGoal} kcal</ThemedText>
        </ThemedText>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: t.backgroundSelected }}>
          <View
            style={{ width: `${pct * 100}%`, height: 8, borderRadius: 4, backgroundColor: eaten > state.calorieGoal ? t.danger : t.accent }}
          />
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {eaten <= state.calorieGoal ? `${state.calorieGoal - eaten} kcal left` : `${eaten - state.calorieGoal} kcal over`}
        </ThemedText>
      </Card>

      <Card title="Today's schedule">
        {todaysTasks.length ? (
          todaysTasks.map((task) => <TaskRow key={task.id} task={task} date={today} />)
        ) : (
          <ThemedText themeColor="textSecondary">Nothing scheduled today. Add items in the Week tab.</ThemedText>
        )}
      </Card>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={{ fontSize: 20, lineHeight: 28 }}>
        {value}
      </ThemedText>
    </View>
  );
}
