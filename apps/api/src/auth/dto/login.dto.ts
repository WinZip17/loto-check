import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'user@mail.ru' })
  @IsEmail({}, { message: 'Некорректный формат email' })
  email!: string;

  @ApiProperty({ example: 'secret123' })
  @IsString()
  @MinLength(1, { message: 'Укажите пароль' })
  password!: string;
}
