import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OptionalCurrentUser } from '../auth/decorators/current-user.decorator';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { User } from '../users/user.entity';
import { LotteryStatusDto } from './dto/lottery-status.dto';
import { LotteriesService } from './lotteries.service';

@ApiTags('lotteries')
@Controller('lotteries')
export class LotteriesController {
  constructor(private readonly lotteriesService: LotteriesService) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Готовые лотереи MVP со светофором и актуальными данными',
    description: 'С JWT — персональные пороги светофора. Без JWT — глобальные дефолты.',
  })
  @ApiOkResponse({ type: [LotteryStatusDto] })
  list(@OptionalCurrentUser() user?: User): Promise<LotteryStatusDto[]> {
    return this.lotteriesService.listReady(user?.id);
  }
}
