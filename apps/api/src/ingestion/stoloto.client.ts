import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { StolotoGamesInfoResponse, StolotoTimeToDrawResponse } from '@loto/shared';
import type { EffectiveIngestionConfig } from './ingestion-config.service';
import { StolotoRequestError } from './stoloto-request.error';

@Injectable()
export class StolotoClient {
  private readonly logger = new Logger(StolotoClient.name);
  private readonly goslotoToken: string;

  constructor(private readonly config: ConfigService) {
    this.goslotoToken = this.config.get<string>('stoloto.goslotoToken') ?? '';
  }

  async fetchGamesInfo(config: EffectiveIngestionConfig): Promise<StolotoGamesInfoResponse> {
    return this.fetchJson<StolotoGamesInfoResponse>(config, config.url);
  }

  async fetchTimeToDraw(config: EffectiveIngestionConfig): Promise<StolotoTimeToDrawResponse> {
    return this.fetchJson<StolotoTimeToDrawResponse>(config, config.timeToDrawUrl);
  }

  private buildHeaders(ingestion: EffectiveIngestionConfig): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Mobile Safari/537.36',
      'X-Requested-With': 'ru.stoloto.mobile',
      Referer: 'https://www.stoloto.ru/',
      'device-type': 'STOLOTO',
      'device-platform': 'ANDROID',
    };
    if (ingestion.goslotoPartner) {
      headers['gosloto-partner'] = ingestion.goslotoPartner;
    }
    if (this.goslotoToken) {
      headers['gosloto-token'] = this.goslotoToken;
    }
    return headers;
  }

  private async fetchJson<T extends { requestStatus?: string }>(
    ingestion: EffectiveIngestionConfig,
    url: string,
  ): Promise<T> {
    const timeoutMs = ingestion.timeoutMs;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        headers: this.buildHeaders(ingestion),
      });

      if (!response.ok) {
        throw new StolotoRequestError(response.status, `Stoloto HTTP ${response.status}: ${response.statusText}`, url);
      }

      const data = (await response.json()) as T;
      if (data.requestStatus && data.requestStatus !== 'success') {
        throw new StolotoRequestError(null, `Stoloto requestStatus=${data.requestStatus}`, url);
      }

      return data;
    } catch (error) {
      if (error instanceof StolotoRequestError) {
        this.logger.error(`Ошибка запроса Stoloto (${url}): ${error.message}`);
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        const timeoutError = new StolotoRequestError(null, `Stoloto: превышен таймаут (${timeoutMs} мс)`, url);
        this.logger.error(`Ошибка запроса Stoloto (${url}): ${timeoutError.message}`);
        throw timeoutError;
      }
      const networkError = new StolotoRequestError(
        null,
        `Stoloto: сетевая ошибка (${error instanceof Error ? error.message : String(error)})`,
        url,
      );
      this.logger.error(`Ошибка запроса Stoloto (${url}): ${networkError.message}`);
      throw networkError;
    } finally {
      clearTimeout(timer);
    }
  }
}
