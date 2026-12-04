# @loto/shared

Общий пакет **«Лотерейный светофор»**.

**Роль пакета:** сид + хелперы + контракты. Runtime-каталог — БД.

- `LOTTERIES` — сид MVP; `getSuperPrizeOddsDenominator` → поле `oddsDenominator` при сиде
- `formatOddsRatio`, `getSuperPrizeOddsDenominatorForBudget`, `ODDS_BUDGET_RUB` (1000), `ODDS_BUDGET_RUB_MIN` / `MAX`, `clampOddsBudgetRub` — для клиентов
- `resolveTrafficLight`, `validateUserLotteryThresholds`, defaults notify
- socket / email / roles / ingestion defaults

```ts
import { LOTTERIES, resolveTrafficLight, validateUserLotteryThresholds, SocketEvents, isRuClusterEmail } from '@loto/shared';
```

После изменений: `pnpm build:shared`.
