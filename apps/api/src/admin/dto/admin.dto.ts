import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ODDS_HINT_FIELD_MAX_LENGTH, ODDS_HINT_LINES_MAX, USER_ROLES, UserRole } from '@loto/shared';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { IsRuClusterEmail } from '../../auth/decorators/is-ru-cluster-email.decorator';

export class OddsHintLineDto {
  @ApiProperty({ example: '11 из 12' })
  @IsString()
  @MinLength(1)
  @MaxLength(ODDS_HINT_FIELD_MAX_LENGTH)
  label!: string;

  @ApiProperty({ example: '1:1.2M' })
  @IsString()
  @MinLength(1)
  @MaxLength(ODDS_HINT_FIELD_MAX_LENGTH)
  odds!: string;
}

export class AdminUserListItemDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ enum: USER_ROLES })
  role!: UserRole;

  @ApiProperty()
  isBlocked!: boolean;

  @ApiProperty()
  createdAt!: Date;
}

export class SetUserBlockedDto {
  @ApiProperty()
  @IsBoolean()
  isBlocked!: boolean;
}

export class UpdateAdminUserDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsRuClusterEmail()
  email?: string;

  @ApiPropertyOptional({ enum: USER_ROLES })
  @IsOptional()
  @IsIn([...USER_ROLES])
  role?: UserRole;
}

export class UpdateAdminLotteryItemDto {
  @ApiProperty()
  @IsString()
  stolotoName!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  stolotoGameUrl?: string | null;

  @ApiPropertyOptional({ description: 'Знаменатель шанса на 1 билет (N в 1:N); 0 = динамический, на сайте «—»' })
  @IsOptional()
  @IsInt()
  @Min(0)
  oddsDenominator?: number | null;

  @ApiPropertyOptional({
    type: [OddsHintLineDto],
    nullable: true,
    description: 'Пояснение шансов по категориям; null/[] — без иконки (i)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(ODDS_HINT_LINES_MAX)
  @ValidateNested({ each: true })
  @Type(() => OddsHintLineDto)
  oddsHintLines?: OddsHintLineDto[] | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  absoluteMinPrize?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  minThreshold?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  desiredThreshold?: number | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isReady?: boolean;
}

export class UpdateAdminLotteriesDto {
  @ApiProperty({ type: [UpdateAdminLotteryItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => UpdateAdminLotteryItemDto)
  items!: UpdateAdminLotteryItemDto[];
}

export class UpdateIngestionConfigDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(8)
  url?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(8)
  timeToDrawUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(5)
  intervalSeconds?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  retryDelaySeconds?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1000)
  timeoutMs?: number;

  @ApiPropertyOptional({ description: 'gosloto-partner; пустая строка — env STOLOTO_GOSLOTO_PARTNER / дефолт' })
  @IsOptional()
  @IsString()
  goslotoPartner?: string;
}
