import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { TRAFFIC_SLOGANS } from '@/theme/tokens';

type Props = {
  collapsed?: boolean;
  budgetRub: number;
};

const LINES: { colorLight: string; colorDark: string; slogan: string; key: keyof typeof TRAFFIC_SLOGANS }[] = [
  { key: 'red', colorLight: '#e0362b', colorDark: '#ff8a80', slogan: TRAFFIC_SLOGANS.red },
  { key: 'yellow', colorLight: '#d99a0d', colorDark: '#f0c86a', slogan: TRAFFIC_SLOGANS.yellow },
  { key: 'green', colorLight: '#1f7f53', colorDark: '#6fd4a8', slogan: TRAFFIC_SLOGANS.green },
];

export function LegendBanner({ collapsed, budgetRub }: Props) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.wrap,
        collapsed && styles.collapsed,
        {
          borderColor: theme.colors.primary,
          backgroundColor: theme.dark ? 'rgba(61, 186, 143, 0.12)' : 'rgba(15, 107, 82, 0.08)',
        },
      ]}
    >
      {LINES.map((line) => {
        const color = theme.dark ? line.colorDark : line.colorLight;
        return (
          <View key={line.key} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: color }]} />
            <Text variant={collapsed ? 'labelMedium' : 'titleSmall'} style={{ color, fontWeight: '700' }}>
              {line.slogan}
            </Text>
          </View>
        );
      })}
      {!collapsed ? (
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
          Цвет строки — сигнал выгоды; рядом шансы на билет и на {budgetRub.toLocaleString('ru-RU')} ₽. Настройте пороги в профиле.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 14,
    borderWidth: 2,
    padding: 12,
    gap: 8,
  },
  collapsed: {
    paddingVertical: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
