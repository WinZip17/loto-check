import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { IngestionConfigService } from './ingestion-config.service';
import { IngestionService } from './ingestion.service';

@Injectable()
export class IngestionScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(IngestionScheduler.name);
  private timer: NodeJS.Timeout | null = null;
  private stopped = false;

  constructor(
    private readonly configService: IngestionConfigService,
    private readonly ingestionService: IngestionService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.configService.ensureDefaultRow();
    void this.loop();
  }

  onModuleDestroy(): void {
    this.stopped = true;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private async loop(): Promise<void> {
    while (!this.stopped) {
      const config = await this.configService.getEffectiveConfig();
      let delaySec = config.intervalSeconds;

      if (!config.enabled) {
        delaySec = Math.max(config.intervalSeconds, 30);
        this.logger.debug('Ingestion выключен, ждём перед следующей проверкой');
      } else {
        try {
          await this.ingestionService.runOnce();
          delaySec = config.intervalSeconds;
        } catch {
          delaySec = config.retryDelaySeconds;
          this.logger.warn(`Ingestion неудачен, повтор через ${delaySec}с (предыдущие данные сохранены)`);
        }
      }

      await this.sleep(delaySec * 1000);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
      this.timer = setTimeout(() => {
        this.timer = null;
        resolve();
      }, ms);
    });
  }
}
