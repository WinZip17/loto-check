import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { StolotoGameInfo, StolotoTimeToDrawItem } from '@loto/shared';
import { Repository } from 'typeorm';
import { GameState } from './game-state.entity';

@Injectable()
export class GamesService {
  constructor(
    @InjectRepository(GameState)
    private readonly games: Repository<GameState>,
  ) {}

  findAll(): Promise<GameState[]> {
    return this.games.find({ order: { name: 'ASC' } });
  }

  findByName(name: string): Promise<GameState | null> {
    return this.games.findOne({ where: { name } });
  }

  /**
   * Upsert данных info-new.
   * remainingSeconds / remainingSyncedAt не трогаем — их пишет только time-to-draw.
   */
  async upsertFromStolotoGames(games: StolotoGameInfo[]): Promise<number> {
    const fetchedAt = new Date();
    let saved = 0;

    for (const game of games) {
      if (!game.name) {
        continue;
      }

      const existing = await this.games.findOne({ where: { name: game.name } });
      const draw = game.draw;
      const drawAt = typeof draw?.date === 'number' ? new Date(draw.date * 1000) : null;
      const status = draw?.status ?? null;
      const incomingSuperPrize = draw?.superPrize !== undefined && draw.superPrize !== null ? String(draw.superPrize) : null;
      // Во время розыгрыша Stoloto часто не отдаёт суперприз — не затираем последний известный (для тултипа «Уточняется»).
      const superPrize = incomingSuperPrize ?? (status === 'PLAYING' && existing?.superPrize != null ? existing.superPrize : null);

      await this.games.save({
        name: game.name,
        status,
        drawAt,
        superPrize,
        jackpotGuaranteed: draw?.jackpotGuaranteed !== undefined && draw.jackpotGuaranteed !== null ? String(draw.jackpotGuaranteed) : null,
        jackpots: Array.isArray(draw?.jackpots) ? draw.jackpots : null,
        betCost: typeof draw?.betCost === 'number' ? draw.betCost : null,
        remainingSeconds: existing?.remainingSeconds ?? null,
        remainingSyncedAt: existing?.remainingSyncedAt ?? null,
        fetchedAt,
      });
      saved += 1;
    }

    return saved;
  }

  /**
   * Обновляет remainingSeconds из time-to-draw.
   * Если строки игры ещё нет — создаём минимальную запись.
   */
  async applyTimeToDraw(draws: StolotoTimeToDrawItem[]): Promise<number> {
    const fetchedAt = new Date();
    let updated = 0;

    for (const draw of draws) {
      if (!draw.game || typeof draw.remainingSeconds !== 'number') {
        continue;
      }

      const existing = await this.games.findOne({ where: { name: draw.game } });
      if (existing) {
        existing.remainingSeconds = draw.remainingSeconds;
        existing.remainingSyncedAt = fetchedAt;
        existing.fetchedAt = fetchedAt;
        await this.games.save(existing);
      } else {
        await this.games.save({
          name: draw.game,
          status: null,
          drawAt: null,
          superPrize: null,
          jackpotGuaranteed: null,
          jackpots: null,
          betCost: null,
          remainingSeconds: draw.remainingSeconds,
          remainingSyncedAt: fetchedAt,
          fetchedAt,
        });
      }
      updated += 1;
    }

    return updated;
  }
}
