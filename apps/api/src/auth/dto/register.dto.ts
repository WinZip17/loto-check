import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';
import { IsRuClusterEmail } from '../decorators/is-ru-cluster-email.decorator';

export class RegisterDto {
  @ApiProperty({ example: 'user@mail.ru' })
  @IsRuClusterEmail()
  email!: string;

  @ApiProperty({ example: 'secret123', minLength: 8 })
  @IsString()
  @MinLength(8, { message: 'Пароль должен содержать минимум 8 символов' })
  password!: string;
}
