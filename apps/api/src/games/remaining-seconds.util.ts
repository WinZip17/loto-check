/**
 * Актуальные секунды до тиража на момент ответа API.
 *
 * 1) Если есть абсолютное `drawAt` — считаем от него (не зависит от момента записи).
 * 2) Иначе: snapshot `remainingSeconds` минус время с `remainingSyncedAt`.
 */
export function computeLiveRemainingSeconds(input: {
  remainingSeconds: number | null | undefined;
  remainingSyncedAt: Date | null | undefined;
  drawAt: Date | null | undefined;
  now?: Date;
}): number | null {
  const now = input.now ?? new Date();

  if (input.drawAt) {
    const drawMs = input.drawAt instanceof Date ? input.drawAt.getTime() : new Date(input.drawAt).getTime();
    if (!Number.isNaN(drawMs)) {
      return Math.max(0, Math.floor((drawMs - now.getTime()) / 1000));
    }
  }

  if (input.remainingSeconds === null || input.remainingSeconds === undefined || Number.isNaN(input.remainingSeconds)) {
    return null;
  }

  if (!input.remainingSyncedAt) {
    return Math.max(0, input.remainingSeconds);
  }

  const syncedMs = input.remainingSyncedAt instanceof Date ? input.remainingSyncedAt.getTime() : new Date(input.remainingSyncedAt).getTime();

  if (Number.isNaN(syncedMs)) {
    return Math.max(0, input.remainingSeconds);
  }

  const elapsedSec = Math.floor((now.getTime() - syncedMs) / 1000);
  return Math.max(0, input.remainingSeconds - elapsedSec);
}
