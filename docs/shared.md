# Пакет `@loto/shared`

Общие типы, константы и чистые функции без зависимости от Nest/React.

Сборка: `pnpm build:shared` (обязательна после изменений исходников для API; web Vite часто резолвит `src` через alias).

## Роль пакета после появления БД-каталога

| Раньше (устаревшее понимание)              | Сейчас                                                             |
| ------------------------------------------ | ------------------------------------------------------------------ |
| «Единственный источник правды по лотереям» | **Сид + хелперы + контракты**. Runtime-каталог — `lottery_configs` |

Не копировать пороги/URL готовых лотерей в `apps/web` или `apps/api` как дублирующие константы для отображения списка — читать из API/БД.

## Основные экспорты

### Лотереи (`lotteries.ts`)

- `LOTTERIES`, `LotteryDefinition`, `LotteryCode` (legacy enum values)
- `getLotteryByCode`, `getLotteryByStolotoName`, `getReadyLotteries`
- `resolveTrafficLight`, `resolveLotteryTrafficLight`
- `getDefaultUserLotterySetting`, `validateUserLotteryThresholds`
- `DEFAULT_NOTIFY_YELLOW`, `DEFAULT_NOTIFY_GREEN`, `DEFAULT_HIDDEN_ON_HOME`
- Расчёт шансов: `combinations`, `getSuperPrizeOddsDenominator`, `formatOddsRatio`, `getSuperPrizeOddsDenominatorForBudget`
- `superPrizeFields` — только для сида/математики, не для отображения на web-таблице

### Socket (`socket.ts`)

`SocketEvents`, `SocketRooms`, `LotterySignalPayload`

### Email / roles / stoloto defaults

`isRuClusterEmail`, `UserRole`, `USER_ROLES`, `DEFAULT_INGESTION_CONFIG`, типы ответов Stoloto

## Правило для AI

Новые доменные константы, общие клиенту и серверу (имена событий, правила email, роли, валидация порогов) — добавлять сюда.  
Не тащить Nest- или React-специфику в shared.
