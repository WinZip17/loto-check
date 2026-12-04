import { useEffect, useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import {
  Alert,
  Anchor,
  Box,
  Button,
  Center,
  Collapse,
  Group,
  Loader,
  Select,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import { formatOddsRatio, getSuperPrizeOddsDenominatorForBudget, ODDS_BUDGET_RUB } from '@loto/shared';
import { Link } from 'react-router-dom';
import { fetchLotterySettings } from '@/api/endpoints';
import type { LotteryStatus } from '@/api/types';
import { BrowserNotifyBanner } from '@/components/BrowserNotifyBanner';
import { GuestRegisterBanner } from '@/components/GuestRegisterBanner';
import { LotteriesLegendBanner } from '@/components/LotteriesLegendBanner';
import { OddsValue } from '@/components/OddsValue';
import { SuperPrizeValue } from '@/components/SuperPrizeValue';
import { useAuthStore } from '@/stores/authStore';
import { useBrowserNotifyStore } from '@/stores/browserNotifyStore';
import { useLotteriesStore } from '@/stores/lotteriesStore';
import { effectiveRemainingSeconds, formatRemaining, formatRub } from '@/utils/format';

type SortKey = 'trafficLight' | 'superPrize' | 'betCost' | 'remaining';
type SortDir = 'asc' | 'desc';

const SORT_STORAGE_KEY = 'loto.lotteries.sort';
const SORT_KEYS: SortKey[] = ['trafficLight', 'superPrize', 'betCost', 'remaining'];

/** red → yellow → green; null в конце при desc (зелёные сверху) */
const TRAFFIC_LIGHT_RANK: Record<string, number> = { red: 0, yellow: 1, green: 2 };

function isSortKey(value: unknown): value is SortKey {
  return typeof value === 'string' && (SORT_KEYS as string[]).includes(value);
}

function isSortDir(value: unknown): value is SortDir {
  return value === 'asc' || value === 'desc';
}

function readStoredSort(): { key: SortKey; dir: SortDir } {
  try {
    const raw = localStorage.getItem(SORT_STORAGE_KEY);
    if (!raw) return { key: 'superPrize', dir: 'desc' };
    const parsed = JSON.parse(raw) as { key?: unknown; dir?: unknown };
    if (isSortKey(parsed.key) && isSortDir(parsed.dir)) {
      return { key: parsed.key, dir: parsed.dir };
    }
  } catch {
    // ignore
  }
  return { key: 'superPrize', dir: 'desc' };
}

function writeStoredSort(key: SortKey, dir: SortDir) {
  try {
    localStorage.setItem(SORT_STORAGE_KEY, JSON.stringify({ key, dir }));
  } catch {
    // ignore
  }
}

type LotteryRow = {
  item: LotteryStatus;
  remaining: number | null;
  gameUrl: string | null;
  oddsOne: string;
  oddsBudget: string;
  /** oddsDenominator === 0 — динамический шанс */
  oddsDynamic: boolean;
};

const ROW_BG: Record<string, string> = {
  red: 'color-mix(in srgb, #e0362b 18%, transparent)',
  yellow: 'color-mix(in srgb, #f5b820 20%, transparent)',
  green: 'color-mix(in srgb, #2a9f68 18%, transparent)',
};

const STOLOTO_BTN_COLOR: Record<string, string> = {
  red: 'red',
  yellow: 'yellow',
  green: 'teal',
};

/** Слоганы как в легенде светофора на главной */
const STOLOTO_SLOGAN: Record<string, string> = {
  red: 'Еще не время',
  yellow: 'Можно, а зачем?',
  green: 'Газу, газу!',
};

function stolotoButtonColor(trafficLight: string | null | undefined): string {
  if (trafficLight && STOLOTO_BTN_COLOR[trafficLight]) {
    return STOLOTO_BTN_COLOR[trafficLight];
  }
  return 'teal';
}

function stolotoSlogan(trafficLight: string | null | undefined): string | null {
  if (trafficLight && STOLOTO_SLOGAN[trafficLight]) {
    return STOLOTO_SLOGAN[trafficLight];
  }
  return null;
}

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'trafficLight', label: 'Светофор' },
  { value: 'superPrize', label: 'Суперприз' },
  { value: 'betCost', label: 'Цена билета' },
  { value: 'remaining', label: 'До тиража' },
];

export function LotteriesPage() {
  const items = useLotteriesStore((s) => s.items);
  const syncedAt = useLotteriesStore((s) => s.syncedAt);
  const loading = useLotteriesStore((s) => s.loading);
  const error = useLotteriesStore((s) => s.error);
  const load = useLotteriesStore((s) => s.load);
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const budgetRub = user?.oddsBudgetRub ?? ODDS_BUDGET_RUB;
  const signalSeen = useBrowserNotifyStore((s) => s.signalSeen);
  const bannerDismissed = useBrowserNotifyStore((s) => s.bannerDismissed);
  const permission = useBrowserNotifyStore((s) => s.permission);
  const refreshPermission = useBrowserNotifyStore((s) => s.refreshPermission);

  const [sortKey, setSortKey] = useState<SortKey>(() => readStoredSort().key);
  const [sortDir, setSortDir] = useState<SortDir>(() => readStoredSort().dir);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  /** null = гость / ещё не загрузили; Set = коды скрытых на главной */
  const [hiddenOnHome, setHiddenOnHome] = useState<Set<string> | null>(null);

  useEffect(() => {
    writeStoredSort(sortKey, sortDir);
  }, [sortKey, sortDir]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!token) {
      setHiddenOnHome(null);
      return;
    }
    let cancelled = false;
    void fetchLotterySettings(token)
      .then((settings) => {
        if (cancelled) return;
        setHiddenOnHome(new Set(settings.filter((s) => s.hiddenOnHome).map((s) => s.lotteryCode)));
      })
      .catch(() => {
        if (!cancelled) setHiddenOnHome(null);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    refreshPermission();
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [refreshPermission]);

  const showNotifyBanner = Boolean(token) && signalSeen && !bannerDismissed && permission === 'default';

  const visibleItems = useMemo(() => {
    if (!hiddenOnHome || hiddenOnHome.size === 0) {
      return items;
    }
    return items.filter((item) => !hiddenOnHome.has(item.code));
  }, [items, hiddenOnHome]);

  const allHiddenOnHome = Boolean(token) && items.length > 0 && visibleItems.length === 0;
  /** Кэш уже на экране, ждём свежий API — скелетон только у «живых» полей */
  const livePending = loading && items.length > 0;

  const rows = useMemo(() => {
    const enriched: LotteryRow[] = visibleItems.map((item) => {
      const remaining = effectiveRemainingSeconds(item.remainingSeconds, syncedAt, nowMs);
      const denom = item.oddsDenominator;
      const oddsDynamic = denom === 0;
      const oddsOne = denom != null && denom > 0 ? formatOddsRatio(denom) : '—';
      const budgetDenom =
        denom != null && denom > 0 && item.betCost != null && item.betCost > 0
          ? getSuperPrizeOddsDenominatorForBudget(denom, item.betCost, budgetRub)
          : null;
      const oddsBudget = budgetDenom != null ? formatOddsRatio(budgetDenom) : '—';

      return {
        item,
        remaining,
        gameUrl: item.stolotoGameUrl ?? null,
        oddsOne,
        oddsBudget,
        oddsDynamic,
      };
    });

    return [...enriched].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      const av = sortValue(a.item, a.remaining, sortKey);
      const bv = sortValue(b.item, b.remaining, sortKey);
      if (av === bv) {
        return a.item.name.localeCompare(b.item.name, 'ru');
      }
      return av < bv ? -1 * mul : 1 * mul;
    });
  }, [visibleItems, syncedAt, nowMs, sortKey, sortDir, budgetRub]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
      return;
    }
    setSortKey(key);
    setSortDir(key === 'remaining' ? 'asc' : 'desc');
  }

  function toggleExpanded(code: string) {
    setExpanded((prev) => ({ ...prev, [code]: !prev[code] }));
  }

  return (
    <Stack gap="lg">
      <Stack gap="md">
        <Title order={2}>Лотереи</Title>
        <LotteriesLegendBanner budgetRub={budgetRub} />
        <BrowserNotifyBanner visible={showNotifyBanner} />
      </Stack>

      {error ? (
        <Alert color="red" title="Не удалось загрузить">
          {error}
        </Alert>
      ) : null}

      {loading && items.length === 0 ? (
        <Center py="xl">
          <Loader color="teal" />
        </Center>
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <Alert color="gray" title="Пока пусто">
          Данные лотерей ещё не получены. Убедитесь, что API запущен и ingestion отработал.
        </Alert>
      ) : null}

      {allHiddenOnHome ? (
        <Alert color="gray" title="Все лотереи скрыты">
          Вы скрыли все лотереи в настройках профиля. Верните нужные в разделе{' '}
          <Text component={Link} to="/profile" span c="teal" td="underline" fw={600}>
            Профиль → Лотереи
          </Text>
          .
        </Alert>
      ) : null}

      {rows.length > 0 ? (
        <>
          <Box visibleFrom="md">
            <LotteriesDesktopTable
              rows={rows}
              budgetRub={budgetRub}
              sortKey={sortKey}
              sortDir={sortDir}
              livePending={livePending}
              onToggleSort={toggleSort}
            />
          </Box>

          <Box hiddenFrom="md">
            <LotteriesMobileList
              rows={rows}
              budgetRub={budgetRub}
              sortKey={sortKey}
              sortDir={sortDir}
              expanded={expanded}
              livePending={livePending}
              onSortKeyChange={(key) => {
                setSortKey(key);
                setSortDir(key === 'remaining' ? 'asc' : 'desc');
              }}
              onToggleDir={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              onToggleExpanded={toggleExpanded}
            />
          </Box>
        </>
      ) : null}

      <GuestRegisterBanner visible={!token} />
    </Stack>
  );
}

function LotteriesDesktopTable({
  rows,
  budgetRub,
  sortKey,
  sortDir,
  livePending,
  onToggleSort,
}: {
  rows: LotteryRow[];
  budgetRub: number;
  sortKey: SortKey;
  sortDir: SortDir;
  livePending: boolean;
  onToggleSort: (key: SortKey) => void;
}) {
  return (
    <Table.ScrollContainer minWidth={960}>
      <Table highlightOnHover={false} verticalSpacing="sm" horizontalSpacing="md" withTableBorder withColumnBorders className="loto-surface-soft">
        <Table.Thead>
          <Table.Tr>
            <Table.Th w={56} style={{ width: 56 }}>
              <SortHeader label="Цвет" active={sortKey === 'trafficLight'} dir={sortDir} onClick={() => onToggleSort('trafficLight')} />
            </Table.Th>
            <Table.Th>Название</Table.Th>
            <Table.Th miw={160} style={{ whiteSpace: 'nowrap' }}>
              <SortHeader label="Суперприз" active={sortKey === 'superPrize'} dir={sortDir} onClick={() => onToggleSort('superPrize')} />
            </Table.Th>
            <Table.Th w={88} style={{ width: 88, whiteSpace: 'nowrap' }}>
              <SortHeader label="Цена" active={sortKey === 'betCost'} dir={sortDir} onClick={() => onToggleSort('betCost')} />
            </Table.Th>
            <Table.Th>Шанс 1 билет</Table.Th>
            <Table.Th>
              <Tooltip
                label={`Отображает общий шанс, если купить билетов на ${budgetRub.toLocaleString('ru-RU')} рублей`}
                multiline
                maw={260}
                withArrow
              >
                <Text span size="sm" fw={700} style={{ cursor: 'help', borderBottom: '1px dotted currentColor' }}>
                  Шанс на {budgetRub.toLocaleString('ru-RU')} ₽
                </Text>
              </Tooltip>
            </Table.Th>
            <Table.Th>
              <SortHeader label="До тиража" active={sortKey === 'remaining'} dir={sortDir} onClick={() => onToggleSort('remaining')} />
            </Table.Th>
            <Table.Th>Играть</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map(({ item, remaining, gameUrl, oddsOne, oddsBudget, oddsDynamic }) => (
            <Table.Tr
              key={item.code}
              className="lottery-table-row"
              style={{
                background: item.trafficLight != null ? ROW_BG[item.trafficLight] : undefined,
              }}
            >
              <Table.Td style={{ width: 56, textAlign: 'center' }}>
                <TrafficLightMark trafficLight={item.trafficLight} />
              </Table.Td>
              <Table.Td>
                <Anchor component={Link} to={`/lotteries/${item.stolotoName}`} fw={600} c="inherit" underline="hover">
                  {item.name}
                </Anchor>
              </Table.Td>
              <Table.Td style={{ whiteSpace: 'nowrap', minWidth: 160 }}>
                {livePending ? (
                  <LiveFieldSkeleton w={120} />
                ) : (
                  <SuperPrizeValue status={item.status} superPrize={item.superPrize} style={{ whiteSpace: 'nowrap' }} />
                )}
              </Table.Td>
              <Table.Td style={{ width: 88, whiteSpace: 'nowrap' }}>{livePending ? <LiveFieldSkeleton w={56} /> : formatRub(item.betCost)}</Table.Td>
              <Table.Td>
                <OddsValue value={oddsOne} dynamic={oddsDynamic} hintLines={item?.oddsHintLines || null} />
              </Table.Td>
              <Table.Td>
                <OddsValue value={oddsBudget} dynamic={oddsDynamic} />
              </Table.Td>
              <Table.Td>
                {livePending ? (
                  <LiveFieldSkeleton w={64} />
                ) : (
                  <Text ff="monospace" fw={600}>
                    {formatRemaining(remaining)}
                  </Text>
                )}
              </Table.Td>
              <Table.Td>{gameUrl ? <StolotoTicketsButton href={gameUrl} trafficLight={item.trafficLight} size="xs" /> : '—'}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

function LotteriesMobileList({
  rows,
  budgetRub,
  sortKey,
  sortDir,
  expanded,
  livePending,
  onSortKeyChange,
  onToggleDir,
  onToggleExpanded,
}: {
  rows: LotteryRow[];
  budgetRub: number;
  sortKey: SortKey;
  sortDir: SortDir;
  expanded: Record<string, boolean>;
  livePending: boolean;
  onSortKeyChange: (key: SortKey) => void;
  onToggleDir: () => void;
  onToggleExpanded: (code: string) => void;
}) {
  return (
    <Stack gap="sm">
      <Group gap="xs" wrap="nowrap" align="flex-end">
        <Select
          label="Сортировка"
          data={SORT_OPTIONS}
          value={sortKey}
          onChange={(value) => {
            if (value === 'trafficLight' || value === 'superPrize' || value === 'betCost' || value === 'remaining') {
              onSortKeyChange(value);
            }
          }}
          allowDeselect={false}
          style={{ flex: 1 }}
        />
        <Button variant="light" color="teal" onClick={onToggleDir} aria-label="Направление сортировки">
          {sortDir === 'asc' ? '↑' : '↓'}
        </Button>
      </Group>

      {rows.map((row) => {
        const { item, remaining, gameUrl, oddsOne, oddsBudget, oddsDynamic } = row;
        const isOpen = Boolean(expanded[item.code]);

        return (
          <Box
            key={item.code}
            className="lottery-mobile-item"
            style={{
              background: item.trafficLight != null ? ROW_BG[item.trafficLight] : 'var(--loto-surface)',
            }}
          >
            <UnstyledButton className="lottery-mobile-summary" onClick={() => onToggleExpanded(item.code)} aria-expanded={isOpen}>
              <Group justify="space-between" wrap="nowrap" gap="sm" align="center">
                <Stack gap={2} style={{ minWidth: 0, flex: 1 }}>
                  <Anchor
                    component={Link}
                    to={`/lotteries/${item.stolotoName}`}
                    fw={700}
                    c="inherit"
                    underline="hover"
                    lineClamp={1}
                    onClick={(e: MouseEvent) => e.stopPropagation()}
                  >
                    {item.name}
                  </Anchor>
                  <Text size="sm" component="div">
                    {livePending ? (
                      <LiveFieldSkeleton w={88} h={14} />
                    ) : (
                      <SuperPrizeValue status={item.status} superPrize={item.superPrize} size="sm" />
                    )}
                  </Text>
                </Stack>
                <Stack gap={2} align="flex-end">
                  {livePending ? (
                    <LiveFieldSkeleton w={56} h={14} />
                  ) : (
                    <Text ff="monospace" fw={700} size="sm">
                      {formatRemaining(remaining)}
                    </Text>
                  )}
                  <Text size="xs" c="dimmed">
                    {isOpen ? 'Свернуть ▲' : 'Подробнее ▼'}
                  </Text>
                </Stack>
              </Group>
            </UnstyledButton>

            <Collapse in={isOpen}>
              <Stack gap="xs" className="lottery-mobile-details" pt="xs">
                <Group justify="space-between">
                  <Text size="sm" c="dimmed">
                    Цена билета
                  </Text>
                  {livePending ? <LiveFieldSkeleton w={64} h={14} /> : <Text size="sm">{formatRub(item.betCost)}</Text>}
                </Group>
                <Group justify="space-between">
                  <Text size="sm" c="dimmed">
                    Шанс 1 билет
                  </Text>
                  <OddsValue value={oddsOne} dynamic={oddsDynamic} size="sm" hintLines={item?.oddsHintLines || null} />
                </Group>
                <Group justify="space-between">
                  <Text size="sm" c="dimmed">
                    Шанс на {budgetRub.toLocaleString('ru-RU')} ₽
                  </Text>
                  <OddsValue value={oddsBudget} dynamic={oddsDynamic} size="sm" />
                </Group>
                {gameUrl ? (
                  <StolotoTicketsButton href={gameUrl} trafficLight={item.trafficLight} fullWidth mt={4} onClick={(e) => e.stopPropagation()} />
                ) : null}
              </Stack>
            </Collapse>
          </Box>
        );
      })}
    </Stack>
  );
}

function LiveFieldSkeleton({ w, h = 16 }: { w: number; h?: number }) {
  return <Skeleton height={h} width={w} radius="sm" />;
}

function sortValue(item: LotteryStatus, remaining: number | null, key: SortKey): number {
  if (key === 'trafficLight') {
    return item.trafficLight != null ? (TRAFFIC_LIGHT_RANK[item.trafficLight] ?? -1) : -1;
  }
  if (key === 'superPrize') {
    return item.superPrize ?? -1;
  }
  if (key === 'betCost') {
    return item.betCost ?? -1;
  }
  return remaining ?? Number.POSITIVE_INFINITY;
}

const TRAFFIC_DOT: Record<string, string> = {
  red: '#e0362b',
  yellow: '#f5b820',
  green: '#2a9f68',
};

function TrafficLightMark({ trafficLight }: { trafficLight: string | null | undefined }) {
  if (!trafficLight || !TRAFFIC_DOT[trafficLight]) {
    return (
      <Text size="sm" c="dimmed">
        —
      </Text>
    );
  }
  const slogan = stolotoSlogan(trafficLight);
  const mark = (
    <Box
      aria-label={slogan ?? trafficLight}
      style={{
        width: 12,
        height: 12,
        borderRadius: '50%',
        background: TRAFFIC_DOT[trafficLight],
        marginInline: 'auto',
      }}
    />
  );
  if (!slogan) return mark;
  return (
    <Tooltip label={slogan} withArrow>
      {mark}
    </Tooltip>
  );
}

function StolotoTicketsButton({
  href,
  trafficLight,
  size,
  fullWidth,
  mt,
  onClick,
}: {
  href: string;
  trafficLight: string | null | undefined;
  size?: 'xs' | 'sm' | 'md';
  fullWidth?: boolean;
  mt?: number | string;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const slogan = stolotoSlogan(trafficLight);
  const button = (
    <Button
      component="a"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      {...(size !== undefined ? { size } : {})}
      color={stolotoButtonColor(trafficLight)}
      variant="filled"
      {...(fullWidth ? { fullWidth: true } : {})}
      {...(mt !== undefined ? { mt } : {})}
      {...(onClick ? { onClick } : {})}
    >
      За билетами
    </Button>
  );

  if (!slogan) {
    return button;
  }

  return (
    <Tooltip label={slogan} withArrow>
      {button}
    </Tooltip>
  );
}

function SortHeader({ label, active, dir, onClick }: { label: string; active: boolean; dir: SortDir; onClick: () => void }) {
  return (
    <UnstyledButton onClick={onClick}>
      <Group gap={4} wrap="nowrap">
        <Text span size="sm" fw={700}>
          {label}
        </Text>
        <Text span size="xs" c={active ? 'teal' : 'dimmed'}>
          {active ? (dir === 'asc' ? '↑' : '↓') : '↕'}
        </Text>
      </Group>
    </UnstyledButton>
  );
}
