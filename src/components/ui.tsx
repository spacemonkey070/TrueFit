import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ScreenProps = {
  title?: string;
  /** A button under the title. The title is centered when there is one. */
  action?: ReactNode;
  /** A bar that stays at the top while the content scrolls. */
  header?: ReactNode;
  children: ReactNode;
};

export function Screen({ title, action, header, children }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const content = (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.screen,
        { paddingTop: (header ? 0 : insets.top) + Spacing.three, paddingBottom: insets.bottom + BottomTabInset + Spacing.four },
      ]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets>
      {title && (
        <View style={action ? styles.titleWithAction : undefined}>
          <ThemedText type="subtitle" style={styles.screenTitle}>
            {title}
          </ThemedText>
          {action}
        </View>
      )}
      {children}
    </ScrollView>
  );
  if (!header) return content;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + Spacing.two, borderBottomColor: theme.backgroundSelected },
        ]}>
        {header}
      </View>
      {content}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const theme = useTheme();
  return <View style={[styles.card, { backgroundColor: theme.backgroundElement }, style]}>{children}</View>;
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'text' | 'danger';
  style?: ViewStyle;
};

export function Button({ label, onPress, variant = 'primary', style }: ButtonProps) {
  const theme = useTheme();
  const bg =
    variant === 'primary' ? theme.accent : variant === 'secondary' ? theme.backgroundSelected : 'transparent';
  const fg =
    variant === 'primary' ? theme.onAccent : variant === 'danger' ? theme.danger : variant === 'text' ? theme.accent : theme.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        variant === 'text' || variant === 'danger' ? styles.buttonBare : null,
        { backgroundColor: bg, opacity: pressed ? 0.6 : 1 },
        style,
      ]}>
      <ThemedText type="smallBold" style={{ color: fg }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function Field(props: TextInputProps) {
  const theme = useTheme();
  return (
    <TextInput
      placeholderTextColor={theme.textSecondary}
      {...props}
      style={[styles.field, { color: theme.text, backgroundColor: theme.background }, props.style]}
    />
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: Spacing.five }}>
      <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
        {children}
      </ThemedText>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  titleWithAction: { alignItems: 'center', gap: Spacing.two },
  screenTitle: { fontWeight: 700 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  card: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  button: {
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonBare: { minHeight: 32, paddingHorizontal: Spacing.one },
  field: {
    minHeight: 44,
    borderRadius: 10,
    paddingHorizontal: Spacing.three,
    fontSize: 17,
  },
});
