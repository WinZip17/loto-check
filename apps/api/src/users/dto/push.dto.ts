import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdatePushSettingsDto {
  @ApiProperty({ description: 'Включить нативные push (FCM)' })
  @IsBoolean()
  pushEnabled!: boolean;
}

export class PushSettingsResponseDto {
  @ApiProperty()
  pushEnabled!: boolean;
}

export class RegisterDeviceTokenDto {
  @ApiProperty({ description: 'FCM device token' })
  @IsString()
  @MinLength(10)
  @MaxLength(512)
  token!: string;

  @ApiProperty({ enum: ['android'], default: 'android' })
  @IsIn(['android'])
  platform!: 'android';
}

export class UnregisterDeviceTokenDto {
  @ApiProperty()
  @IsString()
  @MinLength(10)
  @MaxLength(512)
  token!: string;
}
