import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { TaskRow } from '@/components/TaskRow';
import { useTheme } from '@/components/theme';
import { Body, Button, Card, Empty, Field, H1, H2, ProgressBar, Row, Screen, Stat } from '@/components/ui';
import { toDateKey, WEEKDAY_LONG } from '@/lib/date';
import { tasksForWeekday, useStore } from '@/lib/store';
import { bmi, bmiLabel, formatHeight, formatWeight, weightUnit } from '@/lib/units';

export default function HealthScreen() {
  const t = useTheme();
  const profile = useStore((s) => s.profile);
  const tasks = useStore((s) => s.tasks);
  const weights = useStore((s) => s.weights);
  const foods = useStore((s) => s.foods);
  const logWeight = useStore((s) => s.logWeight);
  const [weightInput, setWeightInput] = useState('');

  const now = new Date();
  const today = toDateKey(now);
  const todaysTasks = tasksForWeekday(tasks, now.getDay());
  const latest = weights[weights.length - 1];
  const unit = weightUnit(profile.units);
  const bmiValue = bmi(latest?.weight, profile.heightCm, profile.units);

  const todayFoods = foods.filter((f) => f.date === today);
  const kcal = todayFoods.reduce((n, f) => n + f.calories, 0);
  const protein = todayFoods.reduce((n, f) => n + (f.proteinG ?? 0), 0);

  const recentWeights = useMemo(() => weights.slice(-14), [weights]);
  const first = weights[0];
  const change = latest && first && weights.length > 1 ? latest.weight - first.weight : null;

  const saveWeight = () => {
    const w = Number(weightInput.replace(',', '.'));
    if (!(w > 0 && w < 1500)) {
      Alert.alert('Enter a valid weight');
      return;
    }
    logWeight(today, w);
    setWeightInput('');
  };

  return (
    <Screen>
      <View>
        <Body muted>{WEEKDAY_LONG[now.getDay()]}, {now.toLocaleDateString([], { month: 'long', day: 'numeric' })}</Body>
        <H1>{profile.name ? `Hi, ${profile.name}` : 'Your health'}</H1>
      </View>

      <Card>
        <Row style={{ alignItems: 'flex-start' }}>
          <Stat label="Weight" value={latest ? `${formatWeight(latest.weight)} ${unit}` : '—'} sub={latest ? `as of ${latest.date}` : 'not logged'} />
          <Stat label="Height" value={formatHeight(profile.heightCm, profile.units)} />
          <Stat
            label="BMI"
            value={bmiValue ? bmiValue.toFixed(1) : '—'}
            sub={bmiValue ? bmiLabel(bmiValue) : profile.heightCm ? 'log weight' : 'set height'}
          />
        </Row>
        {change !== null ? (
          <Body muted style={{ marginTop: 10 }}>
            {change === 0 ? 'No change' : `${change > 0 ? '+' : ''}${change.toFixed(1)} ${unit}`} since {first.date}
          </Body>
        ) : null}
        {recentWeights.length > 1 ? <WeightSparkline values={recentWeights.map((w) => w.weight)} /> : null}
        <Row style={{ marginTop: 12, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Field
              label={`Log today's weight (${unit})`}
              keyboardType="decimal-pad"
              value={weightInput}
              onChangeText={setWeightInput}
              placeholder={latest ? formatWeight(latest.weight) : '180'}
              returnKeyType="done"
              onSubmitEditing={saveWeight}
            />
          </View>
          <Button title="Save" onPress={saveWeight} style={{ marginBottom: 12 }} />
        </Row>
      </Card>

      <Card>
        <H2 right={<Button small variant="ghost" title="Open" onPress={() => router.navigate('/calories')} />}>
          Calories today
        </H2>
        <Row style={{ alignItems: 'baseline' }}>
          <Text style={{ color: t.text, fontSize: 32, fontWeight: '800' }}>{kcal}</Text>
          <Body muted>/ {profile.calorieGoal} kcal</Body>
        </Row>
        <ProgressBar value={kcal} max={profile.calorieGoal} />
        <Body muted style={{ marginTop: 8 }}>
          {Math.max(0, profile.calorieGoal - kcal)} left · {Math.round(protein)} g protein · {todayFoods.length} items
        </Body>
      </Card>

      <Card>
        <H2 right={<Button small variant="ghost" title="Week" onPress={() => router.navigate('/week')} />}>
          Today's plan
        </H2>
        {todaysTasks.length === 0 ? (
          <Empty>Nothing scheduled today. Add tasks from the Week tab.</Empty>
        ) : (
          todaysTasks.map((task) => <TaskRow key={task.id} task={task} date={today} isToday />)
        )}
      </Card>
    </Screen>
  );
}

function WeightSparkline({ values }: { values: number[] }) {
  const t = useTheme();
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 48, gap: 3, marginTop: 12 }}>
      {values.map((v, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height: 8 + ((v - min) / span) * 40,
            borderRadius: 3,
            backgroundColor: i === values.length - 1 ? t.primary : t.chip,
          }}
        />
      ))}
    </View>
  );
}

