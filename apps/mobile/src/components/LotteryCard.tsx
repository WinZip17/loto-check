import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Button, Dialog, IconButton, Portal, Text, useTheme } from 'react-native-paper';
import type { OddsHintLine } from '@loto/shared';
import type { LotteryStatus } from '@/api/types';
import { rowBackground, TRAFFIC_SLOGANS } from '@/theme/tokens';
import { formatRemaining, formatRub } from '@/utils/format';

type Props = {
  item: LotteryStatus;
  remaining: number | null;
  oddsOne: string;
  oddsBudget: string;
  oddsDynamic: boolean;
  budgetRub: number;
  /** Кэш на экране, ждём свежий API — скелетон суперприза / цены / таймера */
  livePending?: boolean;
};

function superPrizeLabel(item: LotteryStatus): string {
  if (item.status === 'PLAYING') {
    return 'Уточняется';
  }
  return formatRub(item.superPrize);
}

export function LotteryCard({ item, remaining, oddsOne, oddsBudget, oddsDynamic, budgetRub, livePending = false }: Props) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [hintsOpen, setHintsOpen] = useState(false);
  const tint = rowBackground(item.trafficLight, theme.dark);
  const slogan =
    item.trafficLight === 'red' || item.trafficLight === 'yellow' || item.trafficLight === 'green' ? TRAFFIC_SLOGANS[item.trafficLight] : null;
  const hintLines = !oddsDynamic && item.oddsHintLines && item.oddsHintLines.length > 0 ? item.oddsHintLines : null;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: tint ?? theme.colors.surface,
          borderColor: theme.colors.outline,
        },
      ]}
    >
      <Pressable onPress={() => setOpen((v) => !v)} style={styles.summary}>
        <View style={styles.summaryMain}>
          <Text variant="titleMedium" numberOfLines={1} style={[styles.name, { color: theme.colors.onSurface }]}>
            {item.name}
          </Text>
          {livePending ? (
            <LiveFieldSkeleton width={88} />
          ) : (
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
              {superPrizeLabel(item)}
            </Text>
          )}
        </View>
        <View style={styles.summaryRight}>
          {livePending ? (
            <LiveFieldSkeleton width={56} />
          ) : (
            <Text variant="titleSmall" style={[styles.mono, { color: theme.colors.onSurface }]}>
              {formatRemaining(remaining)}
            </Text>
          )}
          <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {open ? 'Свернуть ▲' : 'Подробнее ▼'}
          </Text>
        </View>
      </Pressable>

      {open ? (
        <View style={[styles.details, { borderTopColor: theme.colors.outline }]}>
          <Row label="Цена билета" value={formatRub(item.betCost)} pending={livePending} />
          <Row
            label="Шанс 1 билет"
            value={oddsOne}
            hint={oddsDynamic ? 'Динамический шанс' : undefined}
            onInfo={hintLines ? () => setHintsOpen(true) : undefined}
          />
          <Row label={`Шанс на ${budgetRub.toLocaleString('ru-RU')} ₽`} value={oddsBudget} hint={oddsDynamic ? 'Динамический шанс' : undefined} />
          {item.stolotoGameUrl ? (
            <View>
              {slogan ? (
                <Text variant="labelSmall" style={[styles.slogan, { color: theme.colors.onSurfaceVariant }]}>
                  {slogan}
                </Text>
              ) : null}
              <Button mode="contained" onPress={() => void Linking.openURL(item.stolotoGameUrl!)} style={styles.cta}>
                За билетами
              </Button>
            </View>
          ) : null}
        </View>
      ) : null}

      <OddsHintsDialog visible={hintsOpen} lines={hintLines ?? []} onDismiss={() => setHintsOpen(false)} />
    </View>
  );
}

function OddsHintsDialog({ visible, lines, onDismiss }: { visible: boolean; lines: OddsHintLine[]; onDismiss: () => void }) {
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.Title>Шансы по категориям</Dialog.Title>
        <Dialog.Content>
          <View style={styles.hintsList}>
            {lines.map((line) => (
              <View key={`${line.label}-${line.odds}`} style={styles.hintRow}>
                <Text variant="bodyMedium" style={{ flex: 1 }}>
                  {line.label}
                </Text>
                <Text variant="bodyMedium" style={styles.mono}>
                  {line.odds}
                </Text>
              </View>
            ))}
          </View>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>Закрыть</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

function Row({
  label,
  value,
  hint,
  pending,
  onInfo,
}: {
  label: string;
  value: string;
  hint?: string;
  pending?: boolean;
  onInfo?: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, flex: 1 }}>
        {label}
      </Text>
      {pending ? (
        <LiveFieldSkeleton width={64} />
      ) : (
        <View style={styles.valueRow}>
          <Text variant="bodyMedium" style={[styles.mono, { color: theme.colors.onSurface }]} accessibilityHint={hint}>
            {value}
          </Text>
          {onInfo ? (
            <IconButton
              icon="information-outline"
              size={18}
              onPress={onInfo}
              accessibilityLabel="Пояснение шансов"
              style={styles.infoBtn}
            />
          ) : null}
        </View>
      )}
    </View>
  );
}

function LiveFieldSkeleton({ width, height = 14 }: { width: number; height?: number }) {
  const theme = useTheme();
  return (
    <View
      accessibilityLabel="Загрузка"
      style={{
        width,
        height,
        borderRadius: 4,
        backgroundColor: theme.colors.surfaceVariant,
        opacity: 0.85,
      }}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  summaryMain: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  summaryRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  name: {
    fontWeight: '700',
  },
  mono: {
    fontVariant: ['tabular-nums'],
  },
  details: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
  },
  infoBtn: {
    margin: 0,
    marginLeft: -4,
  },
  cta: {
    marginTop: 4,
  },
  slogan: {
    marginBottom: 2,
    fontWeight: '600',
  },
  hintsList: {
    gap: 10,
  },
  hintRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
});
