import { BadGatewayException, Body, Controller, Get, HttpStatus, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@loto/shared';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { IngestionConfigDto } from '../games/dto/game-state.dto';
import { UpdateIngestionConfigDto } from '../admin/dto/admin.dto';
import { IngestionConfigService } from './ingestion-config.service';
import { IngestionService } from './ingestion.service';
import { StolotoRequestError } from './stoloto-request.error';

@ApiTags('ingestion')
@Controller('ingestion')
export class IngestionController {
  constructor(
    private readonly configService: IngestionConfigService,
    private readonly ingestionService: IngestionService,
  ) {}

  @Get('config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SuperAdmin)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Эффективная конфигурация опроса Stoloto (super_admin)',
  })
  @ApiOkResponse({ type: IngestionConfigDto })
  getConfig(): Promise<IngestionConfigDto> {
    return this.configService.getEffectiveConfig();
  }

  @Put('config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SuperAdmin)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Обновить конфигурацию опроса (super_admin)' })
  @ApiOkResponse({ type: IngestionConfigDto })
  updateConfig(@Body() dto: UpdateIngestionConfigDto): Promise<IngestionConfigDto> {
    return this.configService.updateConfig(dto);
  }

  @Post('run')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SuperAdmin)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Принудительный опрос Stoloto (super_admin)' })
  @ApiOkResponse({ description: 'Цикл выполнен' })
  @ApiResponse({ status: HttpStatus.BAD_GATEWAY, description: 'Stoloto недоступен / отклонил запрос; снимок в БД не менялся' })
  async run(): Promise<{ ok: boolean }> {
    try {
      await this.ingestionService.runOnce();
      return { ok: true };
    } catch (error) {
      throw this.toRunHttpError(error);
    }
  }

  private toRunHttpError(error: unknown): BadGatewayException {
    if (error instanceof StolotoRequestError) {
      const detail =
        error.upstreamStatus === 403
          ? 'Stoloto отклонил запрос (HTTP 403 Forbidden). Предыдущие данные сохранены.'
          : error.upstreamStatus != null
            ? `Не удалось опросить Stoloto (HTTP ${error.upstreamStatus}). Предыдущие данные сохранены.`
            : `${error.message}. Предыдущие данные сохранены.`;
      return new BadGatewayException(detail);
    }

    const message = error instanceof Error ? error.message : String(error);
    return new BadGatewayException(`Не удалось выполнить ingestion: ${message}. Предыдущие данные сохранены.`);
  }
}
