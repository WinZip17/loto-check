import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags, ApiTooManyRequestsResponse } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { User } from '../users/user.entity';
import { CreateFeedbackDto, FeedbackMessageDto } from './dto/feedback.dto';
import { FeedbackService } from './feedback.service';

@ApiTags('feedback')
@Controller('feedback')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Post()
  @ApiOperation({ summary: 'Отправить сообщение обратной связи (только JWT)' })
  @ApiCreatedResponse({ type: FeedbackMessageDto })
  @ApiTooManyRequestsResponse({ description: 'Слишком часто / дневной лимит' })
  create(@CurrentUser() user: User, @Body() dto: CreateFeedbackDto): Promise<FeedbackMessageDto> {
    return this.feedback.create(user.id, dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'Мои последние сообщения' })
  @ApiOkResponse({ type: [FeedbackMessageDto] })
  listMine(@CurrentUser() user: User): Promise<FeedbackMessageDto[]> {
    return this.feedback.listMine(user.id);
  }
}
