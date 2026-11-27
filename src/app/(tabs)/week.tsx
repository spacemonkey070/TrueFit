import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { TaskRow } from '@/components/TaskRow';
import { useTheme } from '@/components/theme';
import { Body, Button, Card, Empty, H2, Row, Screen } from '@/components/ui';
import { addDays, shortDate, toDateKey, WEEKDAY_LONG, WEEKDAY_SHORT, weekOf } from '@/lib/date';
import { tasksForWeekday, useStore } from '@/lib/store';

export default function WeekScreen() {
  const t = useTheme();
  const tasks = useStore((s) => s.tasks);
  const completions = useStore((s) => s.completions);
  const [offset, setOffset] = useState(0);

  const todayKey = toDateKey();
  const days = weekOf(addDays(new Date(), offset * 7));

  let planned = 0;
  let done = 0;
  for (const d of days) {
    const key = toDateKey(d);
    if (key > todayKey) continue;
    for (const task of tasksForWeekday(tasks, d.getDay())) {
      planned++;
      if (completions[key]?.[task.id]) done++;
    }
  }

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Button small variant="secondary" title="‹ Prev" onPress={() => setOffset((o) => o - 1)} />
        <Pressable onPress={() => setOffset(0)}>
          <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>
            {offset === 0 ? 'This week' : `${shortDate(days[0])} – ${shortDate(days[6])}`}
          </Text>
        </Pressable>
        <Button small variant="secondary" title="Next ›" onPress={() => setOffset((o) => o + 1)} />
      </Row>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          {days.map((d) => {
            const key = toDateKey(d);
            const dayTasks = tasksForWeekday(tasks, d.getDay());
            const dayDone = dayTasks.filter((x) => completions[key]?.[x.id]).length;
            const isToday = key === todayKey;
            const all = dayTasks.length > 0 && dayDone === dayTasks.length;
            return (
              <View key={key} style={{ alignItems: 'center', flex: 1 }}>
                <Text style={{ color: isToday ? t.primary : t.muted, fontSize: 12, fontWeight: '600' }}>
                  {WEEKDAY_SHORT[d.getDay()]}
                </Text>
                <View
                  style={{
                    marginTop: 6,
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: all ? t.primary : t.chip,
                    borderWidth: isToday ? 2 : 0,
                    borderColor: t.primary,
                  }}
                >
                  <Text style={{ color: all ? t.primaryText : t.text, fontWeight: '700' }}>{d.getDate()}</Text>
                </View>
                <Text style={{ color: t.muted, fontSize: 11, marginTop: 4 }}>
                  {dayTasks.length ? `${dayDone}/${dayTasks.length}` : '·'}
                </Text>
              </View>
            );
          })}
        </Row>
        <Body muted style={{ marginTop: 12 }}>
          {planned ? `${done} of ${planned} scheduled tasks completed so far` : 'No tasks scheduled yet'}
        </Body>
      </Card>

      <Button title="+ Add task" onPress={() => router.push({ pathname: '/task/[id]', params: { id: 'new' } })} />

      {days.map((d) => {
        const key = toDateKey(d);
        const dayTasks = tasksForWeekday(tasks, d.getDay());
        return (
          <Card key={key}>
            <H2>
              {WEEKDAY_LONG[d.getDay()]} <Text style={{ color: t.muted, fontWeight: '400' }}>{shortDate(d)}</Text>
            </H2>
            {dayTasks.length === 0 ? (
              <Empty>Rest day</Empty>
            ) : (
              dayTasks.map((task) => <TaskRow key={task.id} task={task} date={key} isToday={key === todayKey} />)
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
