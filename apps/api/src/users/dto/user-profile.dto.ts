import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsInt, IsString, Max, Min, MinLength, ValidateNested } from 'class-validator';
import { ODDS_BUDGET_RUB_MAX, ODDS_BUDGET_RUB_MIN } from '@loto/shared';

export class UserLotterySettingItemDto {
  @ApiProperty({ example: 'ostatki-sladki' })
  @IsString()
  lotteryCode!: string;

  @ApiProperty({ example: 1_200_000 })
  @IsInt()
  @Min(0)
  minThreshold!: number;

  @ApiProperty({ example: 3_000_000 })
  @IsInt()
  @Min(0)
  desiredThreshold!: number;

  @ApiProperty()
  @IsBoolean()
  notifyYellow!: boolean;

  @ApiProperty()
  @IsBoolean()
  notifyGreen!: boolean;

  @ApiProperty({ description: 'Скрыть на главной странице (фильтр только на клиенте)' })
  @IsBoolean()
  hiddenOnHome!: boolean;
}

export class UpdateUserLotterySettingsDto {
  @ApiProperty({ type: [UserLotterySettingItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => UserLotterySettingItemDto)
  items!: UserLotterySettingItemDto[];
}

export class UserLotterySettingResponseDto {
  @ApiProperty()
  lotteryCode!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  stolotoName!: string;

  @ApiProperty({ description: 'Жёсткий пол — ниже нельзя' })
  absoluteMinPrize!: number;

  @ApiProperty()
  minThreshold!: number;

  @ApiProperty()
  desiredThreshold!: number;

  @ApiProperty({ description: 'Дефолт каталога (для сброса)' })
  defaultMinThreshold!: number;

  @ApiProperty({ description: 'Дефолт каталога (для сброса)' })
  defaultDesiredThreshold!: number;

  @ApiProperty()
  notifyYellow!: boolean;

  @ApiProperty()
  notifyGreen!: boolean;

  @ApiProperty({ description: 'Скрыть на главной странице (фильтр только на клиенте)' })
  hiddenOnHome!: boolean;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  currentPassword!: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8, { message: 'Пароль должен содержать минимум 8 символов' })
  newPassword!: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8, { message: 'Пароль должен содержать минимум 8 символов' })
  newPasswordConfirm!: string;
}

export class UpdateOddsBudgetDto {
  @ApiProperty({ example: 1000, minimum: ODDS_BUDGET_RUB_MIN, maximum: ODDS_BUDGET_RUB_MAX })
  @IsInt({ message: 'Бюджет шанса должен быть целым числом' })
  @Min(ODDS_BUDGET_RUB_MIN, { message: `Минимум ${ODDS_BUDGET_RUB_MIN} ₽` })
  @Max(ODDS_BUDGET_RUB_MAX, { message: `Максимум ${ODDS_BUDGET_RUB_MAX} ₽` })
  oddsBudgetRub!: number;
}

export class OddsBudgetResponseDto {
  @ApiProperty({ example: 1000 })
  oddsBudgetRub!: number;
}
