import { Body, Controller, Delete, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { User } from './user.entity';
import { UsersService } from './users.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PushSettingsResponseDto, RegisterDeviceTokenDto, UnregisterDeviceTokenDto, UpdatePushSettingsDto } from './dto/push.dto';
import {
  ChangePasswordDto,
  OddsBudgetResponseDto,
  UpdateOddsBudgetDto,
  UpdateUserLotterySettingsDto,
  UserLotterySettingResponseDto,
} from './dto/user-profile.dto';

@ApiTags('users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Put('me/password')
  @ApiOperation({ summary: 'Смена пароля' })
  @ApiOkResponse({ description: 'Пароль обновлён' })
  @ApiUnauthorizedResponse()
  async changePassword(@CurrentUser() user: User, @Body() dto: ChangePasswordDto): Promise<{ ok: true }> {
    await this.usersService.changePassword(user.id, dto);
    return { ok: true };
  }

  @Get('me/lottery-settings')
  @ApiOperation({ summary: 'Персональные настройки лотерей' })
  @ApiOkResponse({ type: [UserLotterySettingResponseDto] })
  getLotterySettings(@CurrentUser() user: User): Promise<UserLotterySettingResponseDto[]> {
    return this.usersService.getLotterySettings(user.id);
  }

  @Put('me/lottery-settings')
  @ApiOperation({ summary: 'Сохранить настройки лотерей (все сразу)' })
  @ApiOkResponse({ type: [UserLotterySettingResponseDto] })
  saveLotterySettings(@CurrentUser() user: User, @Body() dto: UpdateUserLotterySettingsDto): Promise<UserLotterySettingResponseDto[]> {
    return this.usersService.saveLotterySettings(user.id, dto);
  }

  @Get('me/odds-budget')
  @ApiOperation({ summary: 'Бюджет (₽) для колонки «шанс на N ₽»' })
  @ApiOkResponse({ type: OddsBudgetResponseDto })
  async getOddsBudget(@CurrentUser() user: User): Promise<OddsBudgetResponseDto> {
    return { oddsBudgetRub: await this.usersService.getOddsBudgetRub(user.id) };
  }

  @Put('me/odds-budget')
  @ApiOperation({ summary: 'Сохранить бюджет шанса (200…100000 ₽)' })
  @ApiOkResponse({ type: OddsBudgetResponseDto })
  async setOddsBudget(@CurrentUser() user: User, @Body() dto: UpdateOddsBudgetDto): Promise<OddsBudgetResponseDto> {
    const oddsBudgetRub = await this.usersService.setOddsBudgetRub(user.id, dto.oddsBudgetRub);
    return { oddsBudgetRub };
  }

  @Get('me/push')
  @ApiOperation({ summary: 'Статус нативных push' })
  @ApiOkResponse({ type: PushSettingsResponseDto })
  async getPush(@CurrentUser() user: User): Promise<PushSettingsResponseDto> {
    return { pushEnabled: await this.usersService.getPushEnabled(user.id) };
  }

  @Put('me/push')
  @ApiOperation({ summary: 'Включить/выключить нативные push' })
  @ApiOkResponse({ type: PushSettingsResponseDto })
  async setPush(@CurrentUser() user: User, @Body() dto: UpdatePushSettingsDto): Promise<PushSettingsResponseDto> {
    const pushEnabled = await this.usersService.setPushEnabled(user.id, dto.pushEnabled);
    return { pushEnabled };
  }

  @Put('me/device-tokens')
  @ApiOperation({ summary: 'Зарегистрировать FCM device token (Android)' })
  @ApiOkResponse({ description: 'Токен сохранён' })
  async registerDeviceToken(@CurrentUser() user: User, @Body() dto: RegisterDeviceTokenDto): Promise<{ ok: true }> {
    await this.usersService.registerDeviceToken(user.id, dto.token, dto.platform);
    return { ok: true };
  }

  @Delete('me/device-tokens')
  @ApiOperation({ summary: 'Удалить FCM device token' })
  @ApiOkResponse({ description: 'Токен удалён' })
  async unregisterDeviceToken(@CurrentUser() user: User, @Body() dto: UnregisterDeviceTokenDto): Promise<{ ok: true }> {
    await this.usersService.unregisterDeviceToken(user.id, dto.token);
    return { ok: true };
  }
}
