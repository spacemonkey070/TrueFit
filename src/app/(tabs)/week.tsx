import { router } from 'expo-router';

import { Button, Card, Screen } from '@/components/kit';
import { TaskRow } from '@/components/task-row';
import { ThemedText } from '@/components/themed-text';
import { DAY_NAMES, dateKey, doneKey, useStore, weekDates } from '@/lib/store';

export default function WeekScreen() {
  const { state } = useStore();
  const days = weekDates();
  const todayKey = dateKey();
  const scheduled = days.flatMap((d) => state.tasks.filter((x) => x.days.includes(d.getDay())).map((x) => doneKey(x.id, d)));
  const completed = scheduled.filter((k) => state.done.includes(k)).length;

  return (
    <Screen>
      <ThemedText type="subtitle">This week</ThemedText>
      <ThemedText themeColor="textSecondary">
        {completed} of {scheduled.length} done
      </ThemedText>
      <Button label="Add schedule item" onPress={() => router.push('/task')} />
      {days.map((d) => {
        const tasks = state.tasks.filter((x) => x.days.includes(d.getDay())).sort((a, b) => a.time.localeCompare(b.time));
        const isToday = dateKey(d) === todayKey;
        return (
          <Card key={d.toISOString()} title={`${DAY_NAMES[d.getDay()]} ${d.getMonth() + 1}/${d.getDate()}${isToday ? ' · Today' : ''}`}>
            {tasks.length ? (
              tasks.map((task) => <TaskRow key={task.id} task={task} date={d} />)
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                Rest day
              </ThemedText>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
