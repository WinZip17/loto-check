import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@loto/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { LotteryCatalogService } from '../lotteries/lottery-catalog.service';
import { UpdateUserLotterySettingsDto, UserLotterySettingResponseDto } from '../users/dto/user-profile.dto';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { AdminUserListItemDto, SetUserBlockedDto, UpdateAdminLotteriesDto, UpdateAdminUserDto } from './dto/admin.dto';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(
    private readonly usersService: UsersService,
    private readonly catalog: LotteryCatalogService,
  ) {}

  @Get('users')
  @Roles(UserRole.Admin)
  @ApiOperation({ summary: 'Список пользователей (admin+)' })
  @ApiOkResponse({ type: [AdminUserListItemDto] })
  async listUsers(): Promise<AdminUserListItemDto[]> {
    const users = await this.usersService.listUsers();
    return users.map((u) => ({
      id: u.id,
      email: u.email,
      role: u.role,
      isBlocked: u.isBlocked,
      createdAt: u.createdAt,
    }));
  }

  @Patch('users/:id/block')
  @Roles(UserRole.Admin)
  @ApiOperation({ summary: 'Блокировка / разблокировка user (не admin/super_admin)' })
  async setBlocked(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetUserBlockedDto,
    @CurrentUser() actor: User,
  ): Promise<AdminUserListItemDto> {
    const u = await this.usersService.setBlocked(id, dto.isBlocked, actor);
    return {
      id: u.id,
      email: u.email,
      role: u.role,
      isBlocked: u.isBlocked,
      createdAt: u.createdAt,
    };
  }

  @Get('users/:id/lottery-settings')
  @Roles(UserRole.Admin)
  @ApiOperation({ summary: 'Настройки лотерей пользователя (admin+)' })
  @ApiOkResponse({ type: [UserLotterySettingResponseDto] })
  getUserSettings(@Param('id', ParseUUIDPipe) id: string): Promise<UserLotterySettingResponseDto[]> {
    return this.usersService.getLotterySettings(id);
  }

  @Put('users/:id/lottery-settings')
  @Roles(UserRole.SuperAdmin)
  @ApiOperation({ summary: 'Изменить настройки лотерей пользователя (super_admin)' })
  saveUserSettings(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateUserLotterySettingsDto): Promise<UserLotterySettingResponseDto[]> {
    return this.usersService.saveLotterySettings(id, dto);
  }

  @Patch('users/:id')
  @Roles(UserRole.SuperAdmin)
  @ApiOperation({ summary: 'Изменить email / роль (super_admin)' })
  async updateUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAdminUserDto,
    @CurrentUser() actor: User,
  ): Promise<AdminUserListItemDto> {
    const u = await this.usersService.updateBySuperAdmin(id, dto, actor.id);
    return {
      id: u.id,
      email: u.email,
      role: u.role,
      isBlocked: u.isBlocked,
      createdAt: u.createdAt,
    };
  }

  @Delete('users/:id')
  @Roles(UserRole.SuperAdmin)
  @ApiOperation({ summary: 'Удалить пользователя (super_admin)' })
  async deleteUser(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: User): Promise<{ ok: true }> {
    await this.usersService.deleteBySuperAdmin(id, actor.id);
    return { ok: true };
  }

  @Get('lotteries')
  @Roles(UserRole.Admin)
  @ApiOperation({ summary: 'Каталог лотерей (все из info-new + конфиг)' })
  listLotteries() {
    return this.catalog.listAdminRows();
  }

  @Put('lotteries')
  @Roles(UserRole.Admin)
  @ApiOperation({ summary: 'Сохранить каталог лотерей (admin / super_admin с разными правами)' })
  updateLotteries(@Body() dto: UpdateAdminLotteriesDto, @CurrentUser() actor: User) {
    return this.catalog.updateMany(dto.items, actor);
  }
}
