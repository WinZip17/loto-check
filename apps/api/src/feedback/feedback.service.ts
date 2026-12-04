import { BadRequestException, HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FEEDBACK_COOLDOWN_SECONDS, FEEDBACK_MAX_PER_DAY } from '@loto/shared';
import { IsNull, MoreThanOrEqual, Not, Repository } from 'typeorm';
import { AdminFeedbackMessageDto, AdminFeedbackQueryDto, FeedbackMessageDto, FeedbackFilter } from './dto/feedback.dto';
import { FeedbackMessage } from './feedback-message.entity';

/** Убирает управляющие символы, оставляя перевод строки и табуляцию. */
export function sanitizeFeedbackText(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

@Injectable()
export class FeedbackService {
  constructor(
    @InjectRepository(FeedbackMessage)
    private readonly messages: Repository<FeedbackMessage>,
  ) {}

  async create(userId: string, input: { subject: string; body: string }): Promise<FeedbackMessageDto> {
    await this.assertRateLimit(userId);

    const saved = await this.messages.save(
      this.messages.create({
        userId,
        subject: sanitizeFeedbackText(input.subject).trim(),
        body: sanitizeFeedbackText(input.body).trim(),
        readAt: null,
        archivedAt: null,
      }),
    );

    return this.toDto(saved);
  }

  async listMine(userId: string): Promise<FeedbackMessageDto[]> {
    const rows = await this.messages.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
    return rows.map((row) => this.toDto(row));
  }

  async listForAdmin(query: AdminFeedbackQueryDto): Promise<AdminFeedbackMessageDto[]> {
    const filter: FeedbackFilter = query.filter ?? 'active';
    const sort = query.sort ?? 'desc';

    const rows = await this.messages.find({
      where:
        filter === 'archived'
          ? { archivedAt: Not(IsNull()) }
          : filter === 'active'
            ? { archivedAt: IsNull() }
            : {},
      relations: { user: true },
      order: { createdAt: sort === 'asc' ? 'ASC' : 'DESC' },
      take: 500,
    });

    return rows.map((row) => ({
      ...this.toDto(row),
      userEmail: row.user?.email ?? '',
    }));
  }

  async markRead(id: string): Promise<AdminFeedbackMessageDto> {
    const row = await this.findOrFail(id);
    if (!row.readAt) {
      row.readAt = new Date();
      await this.messages.save(row);
    }
    return this.withEmail(row);
  }

  async archive(id: string): Promise<AdminFeedbackMessageDto> {
    const row = await this.findOrFail(id);
    if (!row.readAt) {
      throw new BadRequestException('Сначала откройте сообщение, затем архивируйте');
    }
    if (!row.archivedAt) {
      row.archivedAt = new Date();
      await this.messages.save(row);
    }
    return this.withEmail(row);
  }

  async remove(id: string): Promise<{ ok: true }> {
    const row = await this.findOrFail(id);
    await this.messages.remove(row);
    return { ok: true };
  }

  private async findOrFail(id: string): Promise<FeedbackMessage> {
    const row = await this.messages.findOne({ where: { id }, relations: { user: true } });
    if (!row) {
      throw new NotFoundException('Сообщение не найдено');
    }
    return row;
  }

  private async withEmail(row: FeedbackMessage): Promise<AdminFeedbackMessageDto> {
    return { ...this.toDto(row), userEmail: row.user?.email ?? '' };
  }

  private toDto(row: FeedbackMessage): FeedbackMessageDto {
    return {
      id: row.id,
      subject: row.subject,
      body: row.body,
      createdAt: row.createdAt,
      readAt: row.readAt,
      archivedAt: row.archivedAt,
    };
  }

  private async assertRateLimit(userId: string): Promise<void> {
    const now = Date.now();
    const cooldownSince = new Date(now - FEEDBACK_COOLDOWN_SECONDS * 1000);
    const recent = await this.messages.count({ where: { userId, createdAt: MoreThanOrEqual(cooldownSince) } });
    if (recent > 0) {
      throw new HttpException(
        `Слишком часто: следующее сообщение можно отправить через ${FEEDBACK_COOLDOWN_SECONDS} секунд`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const daySince = new Date(now - 24 * 60 * 60 * 1000);
    const perDay = await this.messages.count({ where: { userId, createdAt: MoreThanOrEqual(daySince) } });
    if (perDay >= FEEDBACK_MAX_PER_DAY) {
      throw new HttpException(
        `Лимит ${FEEDBACK_MAX_PER_DAY} сообщений в сутки. Попробуйте позже.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
