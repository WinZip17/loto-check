/** Ошибка HTTP/сети при опросе Stoloto (не путать с нашими 4xx/5xx API). */
export class StolotoRequestError extends Error {
  constructor(
    /** HTTP-статус ответа Stoloto; null — таймаут/сеть без ответа */
    readonly upstreamStatus: number | null,
    message: string,
    readonly url?: string,
  ) {
    super(message);
    this.name = 'StolotoRequestError';
  }
}
