import { ApiProperty } from '@nestjs/swagger';
import { UserRole, USER_ROLES } from '@loto/shared';

export class UserResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ enum: USER_ROLES, example: UserRole.User })
  role!: UserRole;

  @ApiProperty()
  isBlocked!: boolean;

  @ApiProperty({ description: 'Нативные push (FCM), Android' })
  pushEnabled!: boolean;

  @ApiProperty({ description: 'Бюджет (₽) для колонки «шанс на N ₽»', example: 1000 })
  oddsBudgetRub!: number;

  @ApiProperty()
  createdAt!: Date;
}

export class AuthTokensDto {
  @ApiProperty({ description: 'JWT access-токен (MVP: без refresh)' })
  accessToken!: string;

  @ApiProperty({ type: UserResponseDto })
  user!: UserResponseDto;
}
