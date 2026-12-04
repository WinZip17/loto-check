import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FEEDBACK_BODY_MAX_LENGTH, FEEDBACK_BODY_MIN_LENGTH, FEEDBACK_SUBJECT_MAX_LENGTH } from '@loto/shared';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** Управляющие символы (кроме \n и \t) не принимаем. */
// eslint-disable-next-line no-control-regex
const NO_CONTROL_CHARS = /^[^\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]*$/;

export class CreateFeedbackDto {
  @ApiProperty({ example: 'Не работает уведомление', maxLength: FEEDBACK_SUBJECT_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(FEEDBACK_SUBJECT_MAX_LENGTH)
  @Matches(NO_CONTROL_CHARS, { message: 'Тема содержит недопустимые символы' })
  subject!: string;

  @ApiProperty({
    example: 'Описание проблемы…',
    minLength: FEEDBACK_BODY_MIN_LENGTH,
    maxLength: FEEDBACK_BODY_MAX_LENGTH,
  })
  @Transform(trim)
  @IsString()
  @MinLength(FEEDBACK_BODY_MIN_LENGTH)
  @MaxLength(FEEDBACK_BODY_MAX_LENGTH)
  @Matches(NO_CONTROL_CHARS, { message: 'Сообщение содержит недопустимые символы' })
  body!: string;
}

export class FeedbackMessageDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  subject!: string;

  @ApiProperty()
  body!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiPropertyOptional({ nullable: true })
  readAt!: Date | null;

  @ApiPropertyOptional({ nullable: true })
  archivedAt!: Date | null;
}

export class AdminFeedbackMessageDto extends FeedbackMessageDto {
  @ApiProperty()
  userEmail!: string;
}

export const FEEDBACK_FILTER_VALUES = ['active', 'archived', 'all'] as const;
export type FeedbackFilter = (typeof FEEDBACK_FILTER_VALUES)[number];

export class AdminFeedbackQueryDto {
  @ApiPropertyOptional({ enum: FEEDBACK_FILTER_VALUES, default: 'active' })
  @IsOptional()
  @IsIn([...FEEDBACK_FILTER_VALUES])
  filter?: FeedbackFilter;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sort?: 'asc' | 'desc';
}
