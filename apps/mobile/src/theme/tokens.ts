/** Слоганы светофора — синхронно с web */
export const TRAFFIC_SLOGANS: Record<'red' | 'yellow' | 'green', string> = {
  red: 'Еще не время',
  yellow: 'Можно, а зачем?',
  green: 'Газу, газу!',
};

/** Полупрозрачные подложки строк — светлая тема */
export const ROW_BG_LIGHT: Record<string, string> = {
  red: 'rgba(224, 54, 43, 0.16)',
  yellow: 'rgba(245, 184, 32, 0.18)',
  green: 'rgba(42, 159, 104, 0.16)',
};

/** Непрозрачные тона для тёмной темы (читаемый светлый текст на web/native) */
export const ROW_BG_DARK: Record<string, string> = {
  red: '#4a2420',
  yellow: '#4a3c18',
  green: '#1e3d30',
};

export function rowBackground(trafficLight: string | null | undefined, dark: boolean): string | undefined {
  if (!trafficLight) return undefined;
  const map = dark ? ROW_BG_DARK : ROW_BG_LIGHT;
  return map[trafficLight];
}
