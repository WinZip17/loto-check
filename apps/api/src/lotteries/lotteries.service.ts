import { Injectable } from '@nestjs/common';
import { resolveTrafficLight } from '@loto/shared';
import { GamesService } from '../games/games.service';
import { computeLiveRemainingSeconds } from '../games/remaining-seconds.util';
import { UsersService } from '../users/users.service';
import { LotteryStatusDto } from './dto/lottery-status.dto';
import { CatalogLottery, LotteryCatalogService } from './lottery-catalog.service';

@Injectable()
export class LotteriesService {
  constructor(
    private readonly gamesService: GamesService,
    private readonly usersService: UsersService,
    private readonly catalog: LotteryCatalogService,
  ) {}

  async listReady(userId?: string): Promise<LotteryStatusDto[]> {
    const ready = await this.catalog.getReadyCatalog();
    const result: LotteryStatusDto[] = [];
    for (const lottery of ready) {
      result.push(await this.toStatus(lottery, userId));
    }
    return result;
  }

  private async toStatus(lottery: CatalogLottery, userId?: string): Promise<LotteryStatusDto> {
    const game = await this.gamesService.findByName(lottery.stolotoName);
    const superPrize = game?.superPrize !== null && game?.superPrize !== undefined ? Number(game.superPrize) : null;

    let minThreshold = lottery.minThreshold;
    let desiredThreshold = lottery.desiredThreshold;
    if (userId) {
      const personal = await this.usersService.getEffectiveThresholds(userId, lottery.code);
      minThreshold = personal.minThreshold;
      desiredThreshold = personal.desiredThreshold;
    }

    const trafficLight = superPrize !== null && !Number.isNaN(superPrize) ? resolveTrafficLight(superPrize, minThreshold, desiredThreshold) : null;

    return {
      code: lottery.code,
      name: lottery.name,
      stolotoName: lottery.stolotoName,
      stolotoGameUrl: lottery.stolotoGameUrl,
      minThreshold,
      desiredThreshold,
      isReady: lottery.isReady,
      superPrize,
      trafficLight,
      status: game?.status ?? null,
      drawAt: game?.drawAt ?? null,
      betCost: game?.betCost ?? null,
      remainingSeconds: game
        ? computeLiveRemainingSeconds({
            remainingSeconds: game.remainingSeconds,
            remainingSyncedAt: game.remainingSyncedAt,
            drawAt: game.drawAt,
          })
        : null,
      jackpotGuaranteed: game?.jackpotGuaranteed !== null && game?.jackpotGuaranteed !== undefined ? Number(game.jackpotGuaranteed) : null,
      jackpots: game?.jackpots ?? null,
      fetchedAt: game?.fetchedAt ?? null,
      oddsDenominator: lottery.oddsDenominator,
      oddsHintLines: lottery.oddsHintLines,
    };
  }
}
