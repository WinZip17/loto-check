import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TrafficLight } from '@loto/shared';

export class LotteryStatusDto {
  @ApiProperty()
  code!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  stolotoName!: string;

  @ApiPropertyOptional({ description: 'Ссылка на игру Stoloto (может переопределяться админом)' })
  stolotoGameUrl!: string;

  @ApiProperty()
  minThreshold!: number;

  @ApiProperty()
  desiredThreshold!: number;

  @ApiProperty()
  isReady!: boolean;

  @ApiPropertyOptional({ example: 3_000_000 })
  superPrize!: number | null;

  @ApiPropertyOptional({ enum: ['red', 'yellow', 'green'] })
  trafficLight!: TrafficLight | null;

  @ApiPropertyOptional()
  status!: string | null;

  @ApiPropertyOptional()
  drawAt!: Date | null;

  @ApiPropertyOptional()
  betCost!: number | null;

  @ApiPropertyOptional({
    description: 'Актуальные секунды до тиража на момент ответа (с поправкой на время с момента записи / по drawAt)',
  })
  remainingSeconds!: number | null;

  @ApiPropertyOptional()
  jackpotGuaranteed!: number | null;

  @ApiPropertyOptional({ type: [Number] })
  jackpots!: number[] | null;

  @ApiPropertyOptional()
  fetchedAt!: Date | null;

  @ApiPropertyOptional({ example: 709000, description: 'Знаменатель шанса на 1 билет (N в «1:N»); бюджетный шанс считает клиент' })
  oddsDenominator!: number | null;

  @ApiPropertyOptional({
    description: 'Пояснение шансов по категориям [{ label, odds }]; null — без иконки (i)',
    type: 'array',
    items: {
      type: 'object',
      properties: { label: { type: 'string' }, odds: { type: 'string' } },
    },
    nullable: true,
  })
  oddsHintLines!: Array<{ label: string; odds: string }> | null;
}
