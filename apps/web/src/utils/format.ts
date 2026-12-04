export function formatRub(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) {
    return '—';
  }
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function formatRemaining(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds) || seconds <= 0) {
    return '—';
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function effectiveRemainingSeconds(remainingSeconds: number | null | undefined, syncedAt: number | null, nowMs: number): number | null {
  if (remainingSeconds === null || remainingSeconds === undefined || Number.isNaN(remainingSeconds)) {
    return null;
  }
  // Уже 0 с бэка — сразу «нет тиража», без локального пересчёта (иначе при syncedAt > now бывает вспышка 0:01)
  if (remainingSeconds <= 0) {
    return 0;
  }
  if (syncedAt === null) {
    return remainingSeconds;
  }
  const elapsed = Math.max(0, Math.floor((nowMs - syncedAt) / 1000));
  return Math.max(0, remainingSeconds - elapsed);
}

export function trafficLightLabel(light: 'red' | 'yellow' | 'green' | null | undefined): string {
  switch (light) {
    case 'red':
      return 'Красный';
    case 'yellow':
      return 'Жёлтый';
    case 'green':
      return 'Зелёный';
    default:
      return 'Нет данных';
  }
}
