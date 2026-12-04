import { Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@loto/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User } from '../users/user.entity';
import { NotificationsService } from './notifications.service';

/** Отдельный контроллер — чтобы UsersModule не импортировал NotificationsModule (цикл → 502). */
@ApiTags('users')
@Controller('users/me/push')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class PushTestController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('test')
  @Roles(UserRole.SuperAdmin)
  @ApiOperation({ summary: 'Тестовый FCM push себе (только super_admin); время в МСК' })
  @ApiOkResponse({ description: 'sent — сколько устройств получили; requestedAtMsk — момент запроса' })
  sendTestPush(@CurrentUser() user: User): Promise<{ sent: number; requestedAtMsk: string }> {
    return this.notificationsService.sendTestPush(user.id);
  }
}
