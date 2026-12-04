import { useEffect, useMemo } from 'react';
import { Alert, Anchor, Badge, Center, Group, Loader, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { formatOddsRatio, getSuperPrizeOddsDenominatorForBudget, ODDS_BUDGET_RUB, type OddsHintLine } from '@loto/shared';
import { Link, useParams } from 'react-router-dom';
import { OddsValue } from '@/components/OddsValue';
import { SuperPrizeValue } from '@/components/SuperPrizeValue';
import { TrafficLightBadge } from '@/components/TrafficLightBadge';
import { useAuthStore } from '@/stores/authStore';
import { useLotteriesStore } from '@/stores/lotteriesStore';
import { formatDateTime, formatRemaining, formatRub } from '@/utils/format';

export function LotteryDetailPage() {
  const { stolotoName } = useParams<{ stolotoName: string }>();
  const items = useLotteriesStore((s) => s.items);
  const loading = useLotteriesStore((s) => s.loading);
  const error = useLotteriesStore((s) => s.error);
  const load = useLotteriesStore((s) => s.load);
  const budgetRub = useAuthStore((s) => s.user?.oddsBudgetRub) ?? ODDS_BUDGET_RUB;

  useEffect(() => {
    if (items.length === 0) {
      void load();
    }
  }, [items.length, load]);

  const lottery = useMemo(() => items.find((item) => item.stolotoName === stolotoName), [items, stolotoName]);

  const odds = useMemo(() => {
    if (!lottery) return { one: '—', budget: '—', dynamic: false };
    const denom = lottery.oddsDenominator;
    const dynamic = denom === 0;
    const one = denom != null && denom > 0 ? formatOddsRatio(denom) : '—';
    const budgetDenom =
      denom != null && denom > 0 && lottery.betCost != null && lottery.betCost > 0
        ? getSuperPrizeOddsDenominatorForBudget(denom, lottery.betCost, budgetRub)
        : null;
    return {
      one,
      budget: budgetDenom != null ? formatOddsRatio(budgetDenom) : '—',
      dynamic,
    };
  }, [lottery, budgetRub]);

  if (loading && !lottery) {
    return (
      <Center py="xl">
        <Loader color="teal" />
      </Center>
    );
  }

  if (error && !lottery) {
    return (
      <Alert color="red" title="Ошибка">
        {error}
      </Alert>
    );
  }

  if (!lottery) {
    return (
      <Stack>
        <Alert color="yellow" title="Лотерея не найдена">
          Нет данных для «{stolotoName}».
        </Alert>
        <Anchor component={Link} to="/">
          ← К списку
        </Anchor>
      </Stack>
    );
  }

  const stats: { label: string; value: string; oddsOne?: boolean }[] = [
    { label: 'Минимум', value: formatRub(lottery.minThreshold) },
    { label: 'Желаемый', value: formatRub(lottery.desiredThreshold) },
    { label: 'Гарантия', value: formatRub(lottery.jackpotGuaranteed) },
    { label: 'Статус тиража', value: lottery.status ?? '—' },
    { label: 'Розыгрыш', value: formatDateTime(lottery.drawAt) },
    { label: 'До тиража', value: formatRemaining(lottery.remainingSeconds) },
    { label: 'Цена билета', value: formatRub(lottery.betCost) },
    { label: 'Шанс 1 билет', value: odds.dynamic ? '—' : odds.one, oddsOne: true },
    { label: `Шанс на ${budgetRub.toLocaleString('ru-RU')} ₽`, value: odds.dynamic ? '—' : odds.budget },
  ];

  return (
    <Stack gap="lg" maw={720}>
      <Anchor component={Link} to="/" size="sm">
        ← К списку
      </Anchor>

      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={2}>{lottery.name}</Title>
          <Text c="dimmed" size="sm">
            {lottery.stolotoName}
          </Text>
        </div>
        <TrafficLightBadge light={lottery.trafficLight} />
      </Group>

      <Paper p="lg" radius="lg" withBorder className="loto-surface">
        <Stack gap="md">
          <div>
            <Text size="sm" c="dimmed">
              Суперприз
            </Text>
            <div>
              <SuperPrizeValue status={lottery.status} superPrize={lottery.superPrize} fw={700} style={{ fontSize: '2rem' }} />
            </div>
          </div>

          <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="md" verticalSpacing="md">
            {stats.map((item) => (
              <Stat
                key={item.label}
                label={item.label}
                value={item.value}
                dynamic={item.oddsOne ? odds.dynamic : false}
                hintLines={item.oddsOne ? (lottery.oddsHintLines ?? null) : null}
              />
            ))}
          </SimpleGrid>

          <Text size="xs" c="dimmed">
            Обновлено: {formatDateTime(lottery.fetchedAt)}
          </Text>

          {odds.dynamic ? (
            <Text size="sm" c="dimmed">
              Вероятность динамическая — предварительный расчёт невозможен.
            </Text>
          ) : null}

          {lottery.jackpots && lottery.jackpots.length > 0 ? (
            <div>
              <Text size="sm" c="dimmed" mb={6}>
                Jackpots
              </Text>
              <Group gap="xs">
                {lottery.jackpots.map((value, index) => (
                  <Badge key={`${value}-${index}`} variant="light" color="teal">
                    {formatRub(value)}
                  </Badge>
                ))}
              </Group>
            </div>
          ) : null}
        </Stack>
      </Paper>
    </Stack>
  );
}

function Stat({
  label,
  value,
  dynamic = false,
  hintLines = null,
}: {
  label: string;
  value: string;
  dynamic?: boolean;
  hintLines?: OddsHintLine[] | null;
}) {
  return (
    <div>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      {hintLines || dynamic ? (
        <OddsValue value={value} dynamic={dynamic} hintLines={hintLines} />
      ) : (
        <Text fw={600} style={{ overflowWrap: 'anywhere' }}>
          {value}
        </Text>
      )}
    </div>
  );
}
