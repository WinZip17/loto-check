import { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, IconButton, Menu, Text, useTheme } from 'react-native-paper';
import { formatOddsRatio, getSuperPrizeOddsDenominatorForBudget, ODDS_BUDGET_RUB } from '@loto/shared';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname } from 'expo-router';
import { fetchLotterySettings } from '@/api/endpoints';
import { LegendBanner } from '@/components/LegendBanner';
import { GuestRegisterBanner } from '@/components/GuestRegisterBanner';
import { LotteryCard } from '@/components/LotteryCard';
import { openOfflineIfConnectivityError } from '@/navigation/offline';
import { useAuthStore } from '@/stores/authStore';
import { useLotteriesStore } from '@/stores/lotteriesStore';
import { useThemeStore } from '@/stores/themeStore';
import { effectiveRemainingSeconds } from '@/utils/format';

type SortKey = 'trafficLight' | 'superPrize' | 'betCost' | 'remaining';
type SortDir = 'asc' | 'desc';

const SORT_STORAGE_KEY = 'loto-lotteries-sort';
const SORT_KEYS: SortKey[] = ['trafficLight', 'superPrize', 'betCost', 'remaining'];

/** red → yellow → green; при desc зелёные сверху */
const TRAFFIC_LIGHT_RANK: Record<string, number> = { red: 0, yellow: 1, green: 2 };

const SORT_LABEL: Record<SortKey, string> = {
  trafficLight: 'Светофор',
  superPrize: 'Суперприз',
  betCost: 'Цена билета',
  remaining: 'До тиража',
};

function isSortKey(value: unknown): value is SortKey {
  return typeof value === 'string' && (SORT_KEYS as string[]).includes(value);
}

function isSortDir(value: unknown): value is SortDir {
  return value === 'asc' || value === 'desc';
}

const LEGEND_KEY = 'loto-legend-banner-collapsed';

export default function LotteriesScreen() {
  const theme = useTheme();
  const pathname = usePathname();
  const items = useLotteriesStore((s) => s.items);
  const syncedAt = useLotteriesStore((s) => s.syncedAt);
  const loading = useLotteriesStore((s) => s.loading);
  const error = useLotteriesStore((s) => s.error);
  const load = useLotteriesStore((s) => s.load);
  const cacheHydrated = useLotteriesStore((s) => s.cacheHydrated);
  const clearError = useLotteriesStore((s) => s.clearError);
  const token = useAuthStore((s) => s.token);
  const budgetRub = useAuthStore((s) => s.user?.oddsBudgetRub) ?? ODDS_BUDGET_RUB;
  const scheme = useThemeStore((s) => s.scheme);
  const toggleTheme = useThemeStore((s) => s.toggle);

  const [sortKey, setSortKey] = useState<SortKey>('superPrize');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [sortHydrated, setSortHydrated] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [legendCollapsed, setLegendCollapsed] = useState(false);
  const [hiddenOnHome, setHiddenOnHome] = useState<Set<string> | null>(null);
  /** Pull-to-refresh: только индикатор сверху, без скелетона в карточках */
  const [pullRefreshing, setPullRefreshing] = useState(false);

  async function reload(openOfflineOnFail = true) {
    try {
      await load();
    } catch (err) {
      const hasData = useLotteriesStore.getState().items.length > 0;
      // Есть кэш — остаёмся на списке с баннером; без данных — экран «Нет связи»
      if (openOfflineOnFail && !hasData) {
        openOfflineIfConnectivityError(err, pathname || '/');
      }
    }
  }

  async function onPullRefresh() {
    setPullRefreshing(true);
    try {
      await load({ silent: true });
    } catch (err) {
      const hasData = useLotteriesStore.getState().items.length > 0;
      if (!hasData) {
        openOfflineIfConnectivityError(err, pathname || '/');
      }
    } finally {
      setPullRefreshing(false);
    }
  }

  useEffect(() => {
    // Ждём hydrate кэша — иначе при первом load items пустые и скелетон не покажется
    if (!cacheHydrated) return;
    void reload(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- только при смене сессии / готовности кэша
  }, [load, token, cacheHydrated]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    void AsyncStorage.getItem(LEGEND_KEY).then((v) => {
      if (v === '1') setLegendCollapsed(true);
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    void AsyncStorage.getItem(SORT_STORAGE_KEY)
      .then((raw) => {
        if (cancelled || !raw) return;
        try {
          const parsed = JSON.parse(raw) as { key?: unknown; dir?: unknown };
          if (isSortKey(parsed.key) && isSortDir(parsed.dir)) {
            setSortKey(parsed.key);
            setSortDir(parsed.dir);
          }
        } catch {
          // ignore
        }
      })
      .finally(() => {
        if (!cancelled) setSortHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!sortHydrated) return;
    void AsyncStorage.setItem(SORT_STORAGE_KEY, JSON.stringify({ key: sortKey, dir: sortDir })).catch(() => {
      // ignore
    });
  }, [sortKey, sortDir, sortHydrated]);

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

  const visibleItems = useMemo(() => {
    if (!hiddenOnHome || hiddenOnHome.size === 0) return items;
    return items.filter((item) => !hiddenOnHome.has(item.code));
  }, [items, hiddenOnHome]);

  const allHidden = Boolean(token && hiddenOnHome && items.length > 0 && visibleItems.length === 0);
  /** Кэш уже на экране, ждём свежий API (старт / возврат из фона) — не pull-to-refresh */
  const livePending = loading && items.length > 0;

  const rows = useMemo(() => {
    const mul = sortDir === 'asc' ? 1 : -1;
    return [...visibleItems]
      .map((item) => {
        const remaining = effectiveRemainingSeconds(item.remainingSeconds, syncedAt, nowMs);
        const denom = item.oddsDenominator;
        const oddsDynamic = denom === 0;
        const oddsOne = denom != null && denom > 0 ? formatOddsRatio(denom) : '—';
        const budgetDenom =
          denom != null && denom > 0 && item.betCost != null && item.betCost > 0
            ? getSuperPrizeOddsDenominatorForBudget(denom, item.betCost, budgetRub)
            : null;
        return {
          item,
          remaining,
          oddsOne,
          oddsBudget: budgetDenom != null ? formatOddsRatio(budgetDenom) : '—',
          oddsDynamic,
        };
      })
      .sort((a, b) => {
        const av = sortValue(a.item, a.remaining, sortKey);
        const bv = sortValue(b.item, b.remaining, sortKey);
        if (av === bv) {
          return a.item.name.localeCompare(b.item.name, 'ru');
        }
        return av < bv ? -1 * mul : 1 * mul;
      });
  }, [visibleItems, syncedAt, nowMs, sortKey, sortDir, budgetRub]);

  async function toggleLegend() {
    const next = !legendCollapsed;
    setLegendCollapsed(next);
    try {
      await AsyncStorage.setItem(LEGEND_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        style={{ backgroundColor: theme.colors.background }}
        refreshControl={<RefreshControl refreshing={pullRefreshing} onRefresh={() => void onPullRefresh()} />}
      >
        <View style={styles.topRow}>
          <Text variant="headlineSmall" style={[styles.brand, { color: theme.colors.onBackground }]}>
            Лотерейный светофор
          </Text>
          <IconButton
            icon={scheme === 'dark' ? 'white-balance-sunny' : 'moon-waning-crescent'}
            onPress={() => void toggleTheme()}
            accessibilityLabel="Переключить тему"
          />
        </View>

        <Pressable onPress={() => void toggleLegend()}>
          <LegendBanner collapsed={legendCollapsed} budgetRub={budgetRub} />
        </Pressable>

        {error && items.length > 0 ? (
          <View
            style={[
              styles.errorBanner,
              {
                borderColor: theme.colors.error,
                backgroundColor: theme.colors.surfaceVariant,
              },
            ]}
          >
            <Text variant="bodyMedium" style={{ color: theme.colors.error, flex: 1 }}>
              {error}
            </Text>
            <Button
              compact
              mode="contained"
              onPress={() => {
                clearError();
                void reload(true);
              }}
            >
              Обновить
            </Button>
          </View>
        ) : null}

        <View style={styles.sortRow}>
          <Menu
            visible={menuOpen}
            onDismiss={() => setMenuOpen(false)}
            anchor={<IconButton icon="sort" onPress={() => setMenuOpen(true)} accessibilityLabel="Сортировка" />}
          >
            {(Object.keys(SORT_LABEL) as SortKey[]).map((key) => (
              <Menu.Item
                key={key}
                onPress={() => {
                  setSortKey(key);
                  setSortDir(key === 'remaining' ? 'asc' : 'desc');
                  setMenuOpen(false);
                }}
                title={SORT_LABEL[key]}
              />
            ))}
          </Menu>
          <Text variant="bodyMedium" style={{ flex: 1, color: theme.colors.onSurface }}>
            {SORT_LABEL[sortKey]}
          </Text>
          <IconButton
            icon={sortDir === 'asc' ? 'arrow-up' : 'arrow-down'}
            onPress={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
            accessibilityLabel="Направление сортировки"
          />
        </View>

        {loading && items.length === 0 ? <ActivityIndicator style={{ marginTop: 24 }} /> : null}

        {allHidden ? (
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            Все лотереи скрыты. Верните нужные в Профиль → настройки лотерей.
          </Text>
        ) : null}

        {!loading && !error && items.length === 0 ? (
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            Данные лотерей ещё не получены.
          </Text>
        ) : null}

        <View style={styles.list}>
          {rows.map((row) => (
            <LotteryCard
              key={row.item.code}
              item={row.item}
              remaining={row.remaining}
              oddsOne={row.oddsOne}
              oddsBudget={row.oddsBudget}
              oddsDynamic={row.oddsDynamic}
              budgetRub={budgetRub}
              livePending={livePending}
            />
          ))}
        </View>

        {!token ? <GuestRegisterBanner /> : null}
      </ScrollView>
    </View>
  );
}

function sortValue(
  item: { trafficLight: string | null; superPrize: number | null; betCost: number | null; name: string },
  remaining: number | null,
  key: SortKey,
): number {
  if (key === 'trafficLight') {
    return item.trafficLight != null ? (TRAFFIC_LIGHT_RANK[item.trafficLight] ?? -1) : -1;
  }
  if (key === 'superPrize') return item.superPrize ?? -1;
  if (key === 'betCost') return item.betCost ?? -1;
  return remaining ?? Number.POSITIVE_INFINITY;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontWeight: '700', flex: 1 },
  sortRow: { flexDirection: 'row', alignItems: 'center' },
  list: { gap: 10 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
});
