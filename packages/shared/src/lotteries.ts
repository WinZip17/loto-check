/** Внутренние коды лотерей MVP. */
export const LotteryCode = {
  OstatkiSladki: 'ostatki-sladki',
  ProsheChemDvazhdyDva: 'proshe-chem-dvazhdy-dva',
  RapidoStart: 'rapido-start',
} as const;

export type LotteryCode = (typeof LotteryCode)[keyof typeof LotteryCode];

/** Состояние «светофора» по суперпризу. */
export const TrafficLight = {
  Red: 'red',
  Yellow: 'yellow',
  Green: 'green',
} as const;

export type TrafficLight = (typeof TrafficLight)[keyof typeof TrafficLight];

/** Одно игровое поле «k из n» для расчёта шанса суперприза. */
export type CombinationField = {
  n: number;
  k: number;
};

export type LotteryDefinition = {
  code: LotteryCode;
  name: string;
  /** Имя игры в API Столото (`game.name` / `draws[].game`). */
  stolotoName: string;
  /** Страница игры на stoloto.ru */
  stolotoGameUrl: string;
  /**
   * Жёсткий пол суперприза: пользовательский minThreshold не может быть ниже.
   */
  absoluteMinPrize: number;
  /**
   * Минимальный порог суперприза (дефолт для гостей и новых пользователей).
   * Ниже — красный; от min до desired (не включая desired) — жёлтый.
   */
  minThreshold: number;
  /** Желаемый порог суперприза; при достижении и выше — зелёный. */
  desiredThreshold: number;
  /**
   * Поля для выигрыша суперприза (все поля нужно угадать полностью).
   * Шанс одного билета = 1 / Π C(n,k).
   */
  superPrizeFields: readonly CombinationField[];
  /**
   * Лотерея готова к мониторингу/уведомлениям на клиентах.
   * После MVP список расширяется новыми записями с isReady.
   */
  isReady: boolean;
  /** Сопоставление названия подтверждено. */
  mappingConfirmed: boolean;
};

/**
 * Справочник лотерей MVP для **сида** в БД (`lottery_configs`) и формул шансов.
 * Runtime-источник правды каталога — PostgreSQL; не дублировать пороги/URL в apps/* для списка.
 */
export const LOTTERIES: readonly LotteryDefinition[] = [
  {
    code: LotteryCode.OstatkiSladki,
    name: 'Остатки сладки',
    stolotoName: 'ostatki-sladki',
    stolotoGameUrl: 'https://www.stoloto.ru/ostatki-sladki/game',
    absoluteMinPrize: 300_000,
    minThreshold: 1_200_000,
    desiredThreshold: 3_000_000,
    // 12 из 24
    superPrizeFields: [{ n: 24, k: 12 }],
    isReady: true,
    mappingConfirmed: true,
  },
  {
    code: LotteryCode.ProsheChemDvazhdyDva,
    name: 'Проще, чем дважды два',
    stolotoName: 'dvazhdydva',
    stolotoGameUrl: 'https://www.stoloto.ru/dvazhdydva/game',
    absoluteMinPrize: 100_000,
    minThreshold: 300_000,
    desiredThreshold: 700_000,
    // два поля 2 из 26
    superPrizeFields: [
      { n: 26, k: 2 },
      { n: 26, k: 2 },
    ],
    isReady: true,
    mappingConfirmed: true,
  },
  {
    code: LotteryCode.RapidoStart,
    name: 'Рапидо Старт',
    stolotoName: 'rapido2',
    stolotoGameUrl: 'https://www.stoloto.ru/rapido2/game',
    absoluteMinPrize: 350_000,
    minThreshold: 1_500_000,
    desiredThreshold: 3_000_000,
    // 8 из 20 и 1 из 4
    superPrizeFields: [
      { n: 20, k: 8 },
      { n: 4, k: 1 },
    ],
    isReady: true,
    mappingConfirmed: true,
  },
] as const;

/** Карта «название → slug Stoloto» для MVP (расширяется после запуска). */
export const LOTTERY_STOLOTO_NAME_BY_TITLE: Readonly<Record<string, string>> = {
  'Остатки сладки': 'ostatki-sladki',
  'Проще, чем дважды два': 'dvazhdydva',
  'Рапидо Старт': 'rapido2',
};

export function getLotteryByCode(code: string): LotteryDefinition | undefined {
  return LOTTERIES.find((lottery) => lottery.code === code);
}

export function getLotteryByStolotoName(stolotoName: string): LotteryDefinition | undefined {
  return LOTTERIES.find((lottery) => lottery.stolotoName === stolotoName);
}

export function isLotteryCode(value: string): value is LotteryCode {
  return LOTTERIES.some((lottery) => lottery.code === value);
}

export function getReadyLotteries(): readonly LotteryDefinition[] {
  return LOTTERIES.filter((lottery) => lottery.isReady);
}

/**
 * Красный: superPrize < min
 * Жёлтый: min ≤ superPrize < desired
 * Зелёный: superPrize ≥ desired
 */
export function resolveTrafficLight(superPrize: number, minThreshold: number, desiredThreshold: number): TrafficLight {
  if (superPrize >= desiredThreshold) {
    return TrafficLight.Green;
  }
  if (superPrize >= minThreshold) {
    return TrafficLight.Yellow;
  }
  return TrafficLight.Red;
}

export function resolveLotteryTrafficLight(lottery: Pick<LotteryDefinition, 'minThreshold' | 'desiredThreshold'>, superPrize: number): TrafficLight {
  return resolveTrafficLight(superPrize, lottery.minThreshold, lottery.desiredThreshold);
}

/** Дефолты уведомлений = поведение гостя: только green. */
export const DEFAULT_NOTIFY_YELLOW = false;
export const DEFAULT_NOTIFY_GREEN = true;
/** По умолчанию лотерея видна на главной. */
export const DEFAULT_HIDDEN_ON_HOME = false;

export type UserLotterySettingValues = {
  lotteryCode: LotteryCode;
  minThreshold: number;
  desiredThreshold: number;
  notifyYellow: boolean;
  notifyGreen: boolean;
  hiddenOnHome: boolean;
  absoluteMinPrize: number;
};

export function getDefaultUserLotterySetting(lottery: LotteryDefinition): UserLotterySettingValues {
  return {
    lotteryCode: lottery.code,
    minThreshold: lottery.minThreshold,
    desiredThreshold: lottery.desiredThreshold,
    notifyYellow: DEFAULT_NOTIFY_YELLOW,
    notifyGreen: DEFAULT_NOTIFY_GREEN,
    hiddenOnHome: DEFAULT_HIDDEN_ON_HOME,
    absoluteMinPrize: lottery.absoluteMinPrize,
  };
}

/**
 * Проверка пользовательских порогов.
 * @returns текст ошибки на русском или null
 */
export function validateUserLotteryThresholds(input: { absoluteMinPrize: number; minThreshold: number; desiredThreshold: number }): string | null {
  if (!Number.isFinite(input.minThreshold) || !Number.isFinite(input.desiredThreshold)) {
    return 'Пороги должны быть числами';
  }
  if (input.minThreshold < input.absoluteMinPrize) {
    return `Минимальный суперприз не может быть меньше ${input.absoluteMinPrize.toLocaleString('ru-RU')} ₽`;
  }
  if (input.minThreshold >= input.desiredThreshold) {
    return 'Минимальный суперприз должен быть меньше желаемого';
  }
  return null;
}

/** Бюджет (₽) по умолчанию для гостей и новых пользователей. */
export const ODDS_BUDGET_RUB = 1000;

/** Допустимый диапазон персонального бюджета шанса. */
export const ODDS_BUDGET_RUB_MIN = 200;
export const ODDS_BUDGET_RUB_MAX = 100_000;

export function clampOddsBudgetRub(value: number): number {
  if (!Number.isFinite(value)) {
    return ODDS_BUDGET_RUB;
  }
  const n = Math.round(value);
  return Math.min(ODDS_BUDGET_RUB_MAX, Math.max(ODDS_BUDGET_RUB_MIN, n));
}

export function isValidOddsBudgetRub(value: number): boolean {
  return Number.isInteger(value) && value >= ODDS_BUDGET_RUB_MIN && value <= ODDS_BUDGET_RUB_MAX;
}

export function combinations(n: number, k: number): number {
  if (k < 0 || n < 0 || k > n) {
    return 0;
  }
  if (k === 0 || k === n) {
    return 1;
  }
  const kk = Math.min(k, n - k);
  let result = 1;
  for (let i = 1; i <= kk; i += 1) {
    result = (result * (n - kk + i)) / i;
  }
  return Math.round(result);
}

/** Знаменатель шанса суперприза на 1 билет: Π C(n,k). */
export function getSuperPrizeOddsDenominator(lottery: Pick<LotteryDefinition, 'superPrizeFields'>): number {
  return lottery.superPrizeFields.reduce((acc, field) => acc * combinations(field.n, field.k), 1);
}

/**
 * Формат «1:1900k» (тысячи округляются).
 * Для значений &lt; 1000 — без суффикса k.
 */
export function formatOddsRatio(denominator: number): string {
  if (!Number.isFinite(denominator) || denominator <= 0) {
    return '—';
  }
  if (denominator < 1000) {
    return `1:${Math.round(denominator)}`;
  }
  return `1:${Math.round(denominator / 1000)}k`;
}

/**
 * Шанс суперприза при бюджете (₽): знаменатель = baseOdds * betCost / budget.
 * Если бюджет ≤ цены билета — возвращает шанс на 1 билет (baseOddsDenominator).
 */
export function getSuperPrizeOddsDenominatorForBudget(baseOddsDenominator: number, betCost: number, budgetRub: number): number | null {
  if (!Number.isFinite(baseOddsDenominator) || !Number.isFinite(betCost) || !Number.isFinite(budgetRub) || betCost <= 0 || budgetRub <= 0) {
    return null;
  }
  if (baseOddsDenominator <= 0) {
    return null;
  }
  if (budgetRub <= betCost) {
    return baseOddsDenominator;
  }
  return (baseOddsDenominator * betCost) / budgetRub;
}
