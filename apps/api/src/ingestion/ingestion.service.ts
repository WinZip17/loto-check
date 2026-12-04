import { Injectable, Logger } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service';
import { GamesService } from '../games/games.service';
import { IngestionConfigService } from './ingestion-config.service';
import { StolotoClient } from './stoloto.client';

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    private readonly configService: IngestionConfigService,
    private readonly stolotoClient: StolotoClient,
    private readonly gamesService: GamesService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Один цикл: info-new + time-to-draw.
   * Оба запроса должны пройти; иначе данные не меняем (предыдущий снимок остаётся).
   */
  async runOnce(): Promise<boolean> {
    const config = await this.configService.getEffectiveConfig();
    if (!config.enabled) {
      this.logger.debug('Ingestion отключён в конфигурации');
      return true;
    }

    const [infoPayload, timePayload] = await Promise.all([this.stolotoClient.fetchGamesInfo(config), this.stolotoClient.fetchTimeToDraw(config)]);

    const games = infoPayload.games ?? infoPayload.game ?? [];
    const draws = timePayload.draws ?? [];

    const savedGames = await this.gamesService.upsertFromStolotoGames(games);
    const savedTimers = await this.gamesService.applyTimeToDraw(draws);

    await this.notificationsService.afterGamesIngested();

    this.logger.log(`Ingestion OK (${config.source}): games=${savedGames}, timers=${savedTimers}`);
    return true;
  }
}
