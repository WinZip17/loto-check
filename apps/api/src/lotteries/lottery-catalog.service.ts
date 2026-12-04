import { BadRequestException, ForbiddenException, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  getSuperPrizeOddsDenominator,
  LOTTERIES,
  normalizeOddsHintLines,
  UserRole,
  validateUserLotteryThresholds,
  type OddsHintLine,
} from '@loto/shared';
import { Repository } from 'typeorm';
import { GamesService } from '../games/games.service';
import { computeLiveRemainingSeconds } from '../games/remaining-seconds.util';
import { LotteryConfig } from './lottery-config.entity';
import { User } from '../users/user.entity';

/** Старые code из shared → stolotoName (миграция user_lottery_settings). */
const LEGACY_CODE_TO_STOLOTO: Record<string, string> = {
  'ostatki-sladki': 'ostatki-sladki',
  'proshe-chem-dvazhdy-dva': 'dvazhdydva',
  'rapido-start': 'rapido2',
};

export type AdminLotteryRow = {
  stolotoName: string;
  status: string | null;
  superPrize: number | null;
  betCost: number | null;
  drawAt: Date | null;
  remainingSeconds: number | null;
  fetchedAt: Date | null;
  name: string | null;
  stolotoGameUrl: string | null;
  /** Знаменатель «1:N» на 1 билет */
  oddsDenominator: number | null;
  oddsHintLines: OddsHintLine[] | null;
  absoluteMinPrize: number | null;
  minThreshold: number | null;
  desiredThreshold: number | null;
  isReady: boolean;
};

export type CatalogLottery = {
  code: string;
  stolotoName: string;
  name: string;
  stolotoGameUrl: string;
  oddsDenominator: number;
  oddsHintLines: OddsHintLine[] | null;
  absoluteMinPrize: number;
  minThreshold: number;
  desiredThreshold: number;
  isReady: true;
};

export type UpdateAdminLotteryItem = {
  stolotoName: string;
  name?: string | null;
  stolotoGameUrl?: string | null;
  oddsDenominator?: number | null;
  oddsHintLines?: OddsHintLine[] | null;
  absoluteMinPrize?: number | null;
  minThreshold?: number | null;
  desiredThreshold?: number | null;
  isReady?: boolean;
};

@Injectable()
export class LotteryCatalogService implements OnModuleInit {
  private readonly logger = new Logger(LotteryCatalogService.name);

  constructor(
    @InjectRepository(LotteryConfig)
    private readonly configs: Repository<LotteryConfig>,
    private readonly gamesService: GamesService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureSeedFromShared();
    await this.backfillOddsDenominatorFromShared();
    await this.ensureRowsForGames();
  }

  async ensureSeedFromShared(): Promise<void> {
    for (const lottery of LOTTERIES) {
      const existing = await this.configs.findOne({ where: { stolotoName: lottery.stolotoName } });
      if (existing) {
        continue;
      }

      await this.configs.save(
        this.configs.create({
          stolotoName: lottery.stolotoName,
          name: lottery.name,
          stolotoGameUrl: lottery.stolotoGameUrl,
          oddsDenominator: String(getSuperPrizeOddsDenominator(lottery)),
          absoluteMinPrize: lottery.absoluteMinPrize,
          minThreshold: lottery.minThreshold,
          desiredThreshold: lottery.desiredThreshold,
          isReady: lottery.isReady,
        }),
      );
      this.logger.log(`Сид lottery_configs: ${lottery.stolotoName}`);
    }
  }

  /** Для уже залитых строк без odds_denominator — подставить из shared, если лотерея известна. */
  async backfillOddsDenominatorFromShared(): Promise<void> {
    for (const lottery of LOTTERIES) {
      const row = await this.configs.findOne({ where: { stolotoName: lottery.stolotoName } });
      if (!row || toOddsNumber(row.oddsDenominator) != null) {
        continue;
      }
      row.oddsDenominator = String(getSuperPrizeOddsDenominator(lottery));
      await this.configs.save(row);
      this.logger.log(`Backfill odds_denominator: ${lottery.stolotoName}`);
    }
  }

  async ensureRowsForGames(): Promise<void> {
    const games = await this.gamesService.findAll();
    for (const game of games) {
      if (!game.name) continue;
      const existing = await this.configs.findOne({ where: { stolotoName: game.name } });
      if (existing) continue;
      await this.configs.save(
        this.configs.create({
          stolotoName: game.name,
          name: null,
          stolotoGameUrl: null,
          oddsDenominator: null,
          absoluteMinPrize: null,
          minThreshold: null,
          desiredThreshold: null,
          isReady: false,
        }),
      );
      this.logger.log(`Новая лотерея в каталоге: ${game.name}`);
    }
  }

  async getReadyCatalog(): Promise<CatalogLottery[]> {
    await this.ensureSeedFromShared();
    const rows = await this.configs.find({ where: { isReady: true }, order: { name: 'ASC' } });
    return rows
      .filter((r) => this.isCompleteReady(r))
      .map((r) => ({
        code: r.stolotoName,
        stolotoName: r.stolotoName,
        name: r.name!,
        stolotoGameUrl: r.stolotoGameUrl!,
        oddsDenominator: toOddsNumber(r.oddsDenominator)!,
        oddsHintLines: normalizeStoredOddsHintLines(r.oddsHintLines),
        absoluteMinPrize: r.absoluteMinPrize!,
        minThreshold: r.minThreshold!,
        desiredThreshold: r.desiredThreshold!,
        isReady: true as const,
      }));
  }

  async findReadyByCode(code: string): Promise<CatalogLottery | null> {
    const ready = await this.getReadyCatalog();
    return ready.find((r) => r.code === code || r.stolotoName === code) ?? null;
  }

  async listAdminRows(): Promise<AdminLotteryRow[]> {
    await this.ensureSeedFromShared();
    await this.ensureRowsForGames();

    const games = await this.gamesService.findAll();
    const configs = await this.configs.find();
    const configByName = new Map(configs.map((c) => [c.stolotoName, c]));

    const names = new Set<string>([...games.map((g) => g.name), ...configs.map((c) => c.stolotoName)]);

    const rows: AdminLotteryRow[] = [];
    for (const stolotoName of [...names].sort((a, b) => a.localeCompare(b, 'ru'))) {
      const game = games.find((g) => g.name === stolotoName) ?? null;
      const config = configByName.get(stolotoName);
      rows.push({
        stolotoName,
        status: game?.status ?? null,
        superPrize: game?.superPrize != null ? Number(game.superPrize) : null,
        betCost: game?.betCost ?? null,
        drawAt: game?.drawAt ?? null,
        remainingSeconds: game
          ? computeLiveRemainingSeconds({
              remainingSeconds: game.remainingSeconds,
              remainingSyncedAt: game.remainingSyncedAt,
              drawAt: game.drawAt,
            })
          : null,
        fetchedAt: game?.fetchedAt ?? null,
        name: config?.name ?? null,
        stolotoGameUrl: config?.stolotoGameUrl ?? null,
        oddsDenominator: toOddsNumber(config?.oddsDenominator),
        oddsHintLines: normalizeStoredOddsHintLines(config?.oddsHintLines),
        absoluteMinPrize: config?.absoluteMinPrize ?? null,
        minThreshold: config?.minThreshold ?? null,
        desiredThreshold: config?.desiredThreshold ?? null,
        isReady: config?.isReady ?? false,
      });
    }
    return rows;
  }

  async updateMany(items: UpdateAdminLotteryItem[], actor: User): Promise<AdminLotteryRow[]> {
    const isSuper = actor.role === UserRole.SuperAdmin;
    if (actor.role !== UserRole.Admin && !isSuper) {
      throw new ForbiddenException('Недостаточно прав');
    }

    for (const item of items) {
      let row = await this.configs.findOne({ where: { stolotoName: item.stolotoName } });
      if (!row) {
        row = this.configs.create({
          stolotoName: item.stolotoName,
          isReady: false,
        });
      }

      const nextIsReady = isSuper && item.isReady !== undefined ? item.isReady : row.isReady;

      if (!isSuper && item.isReady !== undefined && item.isReady !== row.isReady) {
        throw new ForbiddenException('Только супер-админ может менять isReady');
      }

      if (item.name !== undefined) row.name = emptyToNull(item.name);
      if (item.stolotoGameUrl !== undefined) row.stolotoGameUrl = emptyToNull(item.stolotoGameUrl);
      if (item.oddsDenominator !== undefined) {
        const n = item.oddsDenominator;
        if (n === null) {
          row.oddsDenominator = null;
        } else if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
          throw new BadRequestException(`${item.stolotoName}: oddsDenominator — целое число ≥ 0 (0 = динамический шанс; напр. 709000)`);
        } else {
          row.oddsDenominator = String(n);
        }
      }
      if (item.oddsHintLines !== undefined) {
        try {
          row.oddsHintLines = normalizeOddsHintLines(item.oddsHintLines);
        } catch (error) {
          throw new BadRequestException(
            `${item.stolotoName}: ${error instanceof Error ? error.message : 'некорректные oddsHintLines'}`,
          );
        }
      }
      if (item.absoluteMinPrize !== undefined) row.absoluteMinPrize = item.absoluteMinPrize;
      if (item.minThreshold !== undefined) row.minThreshold = item.minThreshold;
      if (item.desiredThreshold !== undefined) row.desiredThreshold = item.desiredThreshold;
      if (isSuper && item.isReady !== undefined) row.isReady = item.isReady;

      if (nextIsReady || row.isReady) {
        const err = this.validateReadyFields(row);
        if (err) {
          throw new BadRequestException(`${row.stolotoName}: ${err}`);
        }
      }

      if (!isSuper && row.isReady) {
        const err = this.validateReadyFields(row);
        if (err) {
          throw new BadRequestException(`${row.stolotoName}: для готовой лотереи нельзя оставлять пустые обязательные поля (${err})`);
        }
      }

      await this.configs.save(row);
    }

    return this.listAdminRows();
  }

  private validateReadyFields(row: LotteryConfig): string | null {
    if (!row.name?.trim()) return 'нужно название';
    if (!row.stolotoGameUrl?.trim()) return 'нужна ссылка На Столото';
    if (toOddsNumber(row.oddsDenominator) == null) return 'нужен знаменатель шанса (число N в 1:N)';
    if (row.absoluteMinPrize == null || row.minThreshold == null || row.desiredThreshold == null) {
      return 'нужны пороги absoluteMin / min / desired';
    }
    return validateUserLotteryThresholds({
      absoluteMinPrize: row.absoluteMinPrize,
      minThreshold: row.minThreshold,
      desiredThreshold: row.desiredThreshold,
    });
  }

  private isCompleteReady(row: LotteryConfig): boolean {
    return row.isReady && this.validateReadyFields(row) === null;
  }

  getLegacyCodeMap(): Record<string, string> {
    return { ...LEGACY_CODE_TO_STOLOTO };
  }
}

function emptyToNull(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const t = value.trim();
  return t.length === 0 ? null : t;
}

function toOddsNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

/** Из БД без throw — битые данные → null. */
function normalizeStoredOddsHintLines(raw: unknown): OddsHintLine[] | null {
  try {
    return normalizeOddsHintLines(raw ?? null);
  } catch {
    return null;
  }
}
