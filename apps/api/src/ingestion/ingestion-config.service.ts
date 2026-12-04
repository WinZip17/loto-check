import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DEFAULT_INGESTION_CONFIG } from '@loto/shared';
import { Repository } from 'typeorm';
import { IngestionConfig } from './ingestion-config.entity';

export type EffectiveIngestionConfig = {
  key: string;
  url: string;
  timeToDrawUrl: string;
  intervalSeconds: number;
  retryDelaySeconds: number;
  enabled: boolean;
  timeoutMs: number;
  /** Эффективный gosloto-partner (БД → env → дефолт shared). */
  goslotoPartner: string;
  source: 'database' | 'defaults';
};

@Injectable()
export class IngestionConfigService {
  private readonly logger = new Logger(IngestionConfigService.name);

  constructor(
    @InjectRepository(IngestionConfig)
    private readonly configs: Repository<IngestionConfig>,
    private readonly appConfig: ConfigService,
  ) {}

  private resolveGoslotoPartner(fromDatabase: string | null | undefined): string {
    const fromDb = fromDatabase?.trim();
    if (fromDb) {
      return fromDb;
    }
    return this.appConfig.get<string>('stoloto.goslotoPartner') ?? DEFAULT_INGESTION_CONFIG.goslotoPartner;
  }

  async getEffectiveConfig(key = DEFAULT_INGESTION_CONFIG.key): Promise<EffectiveIngestionConfig> {
    try {
      const row = await this.configs.findOne({ where: { key } });
      if (row) {
        return {
          key: row.key,
          url: row.url,
          timeToDrawUrl: row.timeToDrawUrl || DEFAULT_INGESTION_CONFIG.timeToDrawUrl,
          intervalSeconds: row.intervalSeconds,
          retryDelaySeconds: row.retryDelaySeconds,
          enabled: row.enabled,
          timeoutMs: row.timeoutMs,
          goslotoPartner: this.resolveGoslotoPartner(row.goslotoPartner),
          source: 'database',
        };
      }
    } catch (error) {
      this.logger.warn(`Не удалось прочитать ingestion_configs, используем дефолты: ${String(error)}`);
    }

    return {
      key: DEFAULT_INGESTION_CONFIG.key,
      url: DEFAULT_INGESTION_CONFIG.url,
      timeToDrawUrl: DEFAULT_INGESTION_CONFIG.timeToDrawUrl,
      intervalSeconds: DEFAULT_INGESTION_CONFIG.intervalSeconds,
      retryDelaySeconds: DEFAULT_INGESTION_CONFIG.retryDelaySeconds,
      enabled: DEFAULT_INGESTION_CONFIG.enabled,
      timeoutMs: DEFAULT_INGESTION_CONFIG.timeoutMs,
      goslotoPartner: this.resolveGoslotoPartner(''),
      source: 'defaults',
    };
  }

  async updateConfig(
    patch: Partial<{
      url: string;
      timeToDrawUrl: string;
      intervalSeconds: number;
      retryDelaySeconds: number;
      enabled: boolean;
      timeoutMs: number;
      goslotoPartner: string;
    }>,
  ): Promise<EffectiveIngestionConfig> {
    await this.ensureDefaultRow();
    const row = await this.configs.findOne({ where: { key: DEFAULT_INGESTION_CONFIG.key } });
    if (!row) {
      throw new BadRequestException('Конфигурация ingestion не найдена');
    }

    if (patch.url !== undefined) {
      row.url = patch.url.trim();
    }
    if (patch.timeToDrawUrl !== undefined) {
      row.timeToDrawUrl = patch.timeToDrawUrl.trim();
    }
    if (patch.intervalSeconds !== undefined) {
      if (patch.intervalSeconds < 5) {
        throw new BadRequestException('intervalSeconds должен быть ≥ 5');
      }
      row.intervalSeconds = patch.intervalSeconds;
    }
    if (patch.retryDelaySeconds !== undefined) {
      if (patch.retryDelaySeconds < 1) {
        throw new BadRequestException('retryDelaySeconds должен быть ≥ 1');
      }
      row.retryDelaySeconds = patch.retryDelaySeconds;
    }
    if (patch.enabled !== undefined) {
      row.enabled = patch.enabled;
    }
    if (patch.timeoutMs !== undefined) {
      if (patch.timeoutMs < 1000) {
        throw new BadRequestException('timeoutMs должен быть ≥ 1000');
      }
      row.timeoutMs = patch.timeoutMs;
    }
    if (patch.goslotoPartner !== undefined) {
      row.goslotoPartner = patch.goslotoPartner.trim();
    }

    await this.configs.save(row);
    return this.getEffectiveConfig();
  }

  async ensureDefaultRow(): Promise<void> {
    try {
      const existing = await this.configs.findOne({
        where: { key: DEFAULT_INGESTION_CONFIG.key },
      });

      if (!existing) {
        await this.configs.save(
          this.configs.create({
            key: DEFAULT_INGESTION_CONFIG.key,
            url: DEFAULT_INGESTION_CONFIG.url,
            timeToDrawUrl: DEFAULT_INGESTION_CONFIG.timeToDrawUrl,
            intervalSeconds: DEFAULT_INGESTION_CONFIG.intervalSeconds,
            retryDelaySeconds: DEFAULT_INGESTION_CONFIG.retryDelaySeconds,
            enabled: DEFAULT_INGESTION_CONFIG.enabled,
            timeoutMs: DEFAULT_INGESTION_CONFIG.timeoutMs,
            goslotoPartner: DEFAULT_INGESTION_CONFIG.goslotoPartner,
          }),
        );
        this.logger.log('Создана запись ingestion_configs с дефолтными значениями');
        return;
      }

      if (!existing.timeToDrawUrl) {
        existing.timeToDrawUrl = DEFAULT_INGESTION_CONFIG.timeToDrawUrl;
        await this.configs.save(existing);
        this.logger.log('В ingestion_configs добавлен timeToDrawUrl по умолчанию');
      }
    } catch (error) {
      this.logger.warn(`Не удалось создать/обновить дефолтный ingestion config: ${String(error)}`);
    }
  }
}
