/** Строка пояснения шанса (категория приза → отображаемый шанс). */
export type OddsHintLine = {
  label: string;
  odds: string;
};

export const ODDS_HINT_LINES_MAX = 8;
export const ODDS_HINT_FIELD_MAX_LENGTH = 64;

/**
 * Нормализует список строк для каталога.
 * Пустые / слишком длинные отбрасывает; `null`/`[]` → `null` (иконки нет).
 * При превышении лимита строк или неверном типе — throws Error с русским текстом.
 */
export function normalizeOddsHintLines(raw: unknown): OddsHintLine[] | null {
  if (raw === null || raw === undefined) {
    return null;
  }
  if (!Array.isArray(raw)) {
    throw new Error('oddsHintLines должен быть массивом');
  }
  if (raw.length > ODDS_HINT_LINES_MAX) {
    throw new Error(`oddsHintLines: не больше ${ODDS_HINT_LINES_MAX} строк`);
  }

  const result: OddsHintLine[] = [];
  for (const item of raw) {
    if (item === null || typeof item !== 'object') {
      continue;
    }
    const label = typeof (item as { label?: unknown }).label === 'string' ? (item as { label: string }).label.trim() : '';
    const odds = typeof (item as { odds?: unknown }).odds === 'string' ? (item as { odds: string }).odds.trim() : '';
    if (!label && !odds) {
      continue;
    }
    if (!label || !odds) {
      throw new Error('oddsHintLines: у каждой строки нужны и label, и odds');
    }
    if (label.length > ODDS_HINT_FIELD_MAX_LENGTH || odds.length > ODDS_HINT_FIELD_MAX_LENGTH) {
      throw new Error(`oddsHintLines: label и odds — не длиннее ${ODDS_HINT_FIELD_MAX_LENGTH} символов`);
    }
    result.push({ label, odds });
  }

  return result.length === 0 ? null : result;
}
