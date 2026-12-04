import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GameStateDto {
  @ApiProperty({ example: 'ostatki-sladki' })
  name!: string;

  @ApiPropertyOptional({ example: 'WAITING' })
  status!: string | null;

  @ApiPropertyOptional({
    description: 'Время розыгрыша (из draw.date, unix → ISO)',
  })
  drawAt!: Date | null;

  @ApiPropertyOptional({ example: 300000 })
  superPrize!: number | null;

  @ApiPropertyOptional({ example: 300000 })
  jackpotGuaranteed!: number | null;

  @ApiPropertyOptional({ type: [Number], example: [300000] })
  jackpots!: number[] | null;

  @ApiPropertyOptional({ example: 15, description: 'Цена билета (draw.betCost)' })
  betCost!: number | null;

  @ApiPropertyOptional({
    example: 811,
    description: 'Актуальные секунды до тиража на момент ответа (с поправкой на время с момента записи / по drawAt)',
  })
  remainingSeconds!: number | null;

  @ApiProperty({ description: 'Время последнего успешного обновления с API' })
  fetchedAt!: Date;
}

export class IngestionConfigDto {
  @ApiProperty()
  key!: string;

  @ApiProperty({ description: 'URL info-new' })
  url!: string;

  @ApiProperty({ description: 'URL time-to-draw' })
  timeToDrawUrl!: string;

  @ApiProperty()
  intervalSeconds!: number;

  @ApiProperty()
  retryDelaySeconds!: number;

  @ApiProperty()
  enabled!: boolean;

  @ApiProperty()
  timeoutMs!: number;

  @ApiProperty({ description: 'Эффективный gosloto-partner (заголовок QRATOR)' })
  goslotoPartner!: string;

  @ApiProperty({ enum: ['database', 'defaults'] })
  source!: 'database' | 'defaults';
}
