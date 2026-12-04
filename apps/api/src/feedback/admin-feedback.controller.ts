import { Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@loto/shared';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminFeedbackMessageDto, AdminFeedbackQueryDto } from './dto/feedback.dto';
import { FeedbackService } from './feedback.service';

@ApiTags('admin-feedback')
@Controller('admin/feedback')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AdminFeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Get()
  @Roles(UserRole.Admin)
  @ApiOperation({ summary: 'Сообщения обратной связи (admin+): фильтр и сортировка по дате' })
  @ApiOkResponse({ type: [AdminFeedbackMessageDto] })
  list(@Query() query: AdminFeedbackQueryDto): Promise<AdminFeedbackMessageDto[]> {
    return this.feedback.listForAdmin(query);
  }

  @Patch(':id/read')
  @Roles(UserRole.Admin)
  @ApiOperation({ summary: 'Отметить сообщение прочитанным (admin+)' })
  @ApiOkResponse({ type: AdminFeedbackMessageDto })
  markRead(@Param('id', ParseUUIDPipe) id: string): Promise<AdminFeedbackMessageDto> {
    return this.feedback.markRead(id);
  }

  @Patch(':id/archive')
  @Roles(UserRole.Admin)
  @ApiOperation({ summary: 'Архивировать прочитанное сообщение (admin+)' })
  @ApiOkResponse({ type: AdminFeedbackMessageDto })
  archive(@Param('id', ParseUUIDPipe) id: string): Promise<AdminFeedbackMessageDto> {
    return this.feedback.archive(id);
  }

  @Delete(':id')
  @Roles(UserRole.SuperAdmin)
  @ApiOperation({ summary: 'Удалить сообщение (super_admin)' })
  @ApiOkResponse({ description: 'Удалено' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<{ ok: true }> {
    return this.feedback.remove(id);
  }
}
