import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GameState } from './game-state.entity';
import { GameStateDto } from './dto/game-state.dto';
import { GamesService } from './games.service';
import { computeLiveRemainingSeconds } from './remaining-seconds.util';

@ApiTags('games')
@Controller('games')
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  @Get()
  @ApiOperation({ summary: 'Актуальные состояния игр Stoloto' })
  @ApiOkResponse({ type: [GameStateDto] })
  async list(): Promise<GameStateDto[]> {
    const rows = await this.gamesService.findAll();
    return rows.map((row) => this.toDto(row));
  }

  @Get(':name')
  @ApiOperation({ summary: 'Состояние одной игры по name из API' })
  @ApiOkResponse({ type: GameStateDto })
  async one(@Param('name') name: string): Promise<GameStateDto> {
    const row = await this.gamesService.findByName(name);
    if (!row) {
      throw new NotFoundException(`Игра «${name}» не найдена`);
    }
    return this.toDto(row);
  }

  private toDto(row: GameState): GameStateDto {
    return {
      name: row.name,
      status: row.status,
      drawAt: row.drawAt,
      superPrize: row.superPrize !== null ? Number(row.superPrize) : null,
      jackpotGuaranteed: row.jackpotGuaranteed !== null ? Number(row.jackpotGuaranteed) : null,
      jackpots: row.jackpots,
      betCost: row.betCost,
      remainingSeconds: computeLiveRemainingSeconds({
        remainingSeconds: row.remainingSeconds,
        remainingSyncedAt: row.remainingSyncedAt,
        drawAt: row.drawAt,
      }),
      fetchedAt: row.fetchedAt,
    };
  }
}
