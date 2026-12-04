/**
 * Допустимые зоны email для регистрации (РФ / ru-кластер).
 * Список уточняется на этапе Auth; здесь стартовый дефолт.
 */
export const RU_CLUSTER_EMAIL_TLDS = [
  'ru',
  'su',
  'рф',
  'xn--p1ai', // .рф (punycode)
] as const;

export type RuClusterEmailTld = (typeof RU_CLUSTER_EMAIL_TLDS)[number];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

function extractTld(email: string): string | null {
  const at = email.lastIndexOf('@');
  if (at < 0) {
    return null;
  }

  const domain = email.slice(at + 1).toLowerCase();
  const lastDot = domain.lastIndexOf('.');
  if (lastDot < 0 || lastDot === domain.length - 1) {
    return null;
  }

  return domain.slice(lastDot + 1);
}

/** Проверка формата email и принадлежности к ru-кластеру. */
export function isRuClusterEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(normalized)) {
    return false;
  }

  const tld = extractTld(normalized);
  if (!tld) {
    return false;
  }

  return (RU_CLUSTER_EMAIL_TLDS as readonly string[]).includes(tld);
}
