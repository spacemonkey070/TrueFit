import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Screen({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <ScrollView
      style={{ backgroundColor: t.background }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.screen}>
      {children}
    </ScrollView>
  );
}

export function Card({ title, children, right }: { title?: string; children: ReactNode; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: t.backgroundElement }]}>
      {(title || right) && (
        <View style={styles.row}>
          <ThemedText type="smallBold" themeColor="textSecondary" style={{ flex: 1 }}>
            {title?.toUpperCase()}
          </ThemedText>
          {right}
        </View>
      )}
      {children}
    </View>
  );
}

type ButtonProps = { label: string; onPress: () => void; kind?: 'primary' | 'plain' | 'danger'; disabled?: boolean; style?: ViewStyle };
export function Button({ label, onPress, kind = 'primary', disabled, style }: ButtonProps) {
  const t = useTheme();
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: primary ? t.accent : t.backgroundSelected, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
        style,
      ]}>
      <ThemedText type="smallBold" style={{ color: primary ? '#fff' : kind === 'danger' ? t.danger : t.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={t.textSecondary}
        style={[styles.input, { color: t.text, backgroundColor: t.background, borderColor: t.backgroundSelected }]}
        {...props}
      />
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: selected ? t.accent : t.backgroundSelected }]}>
      <ThemedText type="small" style={{ color: selected ? '#fff' : t.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  screen: { padding: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.six },
  card: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  button: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: Spacing.three, alignItems: 'center' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  chip: { borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
});
