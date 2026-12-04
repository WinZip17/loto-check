import { plainToInstance, Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min, validateSync } from 'class-validator';

class EnvironmentVariables {
  @IsOptional()
  @IsString()
  NODE_ENV = 'development';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 3000;

  @IsString()
  @IsNotEmpty()
  DATABASE_HOST!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  DATABASE_PORT = 5432;

  @IsString()
  @IsNotEmpty()
  DATABASE_USER!: string;

  @IsString()
  DATABASE_PASSWORD!: string;

  @IsString()
  @IsNotEmpty()
  DATABASE_NAME!: string;

  @IsString()
  @IsNotEmpty()
  JWT_SECRET!: string;

  /** Например: 7d, 24h. Access-only JWT на MVP. */
  @IsOptional()
  @IsString()
  JWT_EXPIRES_IN = '7d';

  /** true/false — TypeORM synchronize (для демо-VPS можно true при NODE_ENV=production). */
  @IsOptional()
  @IsString()
  TYPEORM_SYNCHRONIZE?: string;

  /** Путь к JSON service account Firebase (предпочтительно для Docker). */
  @IsOptional()
  @IsString()
  FCM_SERVICE_ACCOUNT_FILE?: string;

  /** JSON service account Firebase (FCM). Пусто = push выключены на сервере. Хрупко в .env. */
  @IsOptional()
  @IsString()
  FCM_SERVICE_ACCOUNT_JSON?: string;

  /** Partner-id Столото (QRATOR). Опционально — дефолт в configuration.ts. */
  @IsOptional()
  @IsString()
  STOLOTO_GOSLOTO_PARTNER?: string;

  /** Опциональный gosloto-token; для публичных endpoints не нужен. */
  @IsOptional()
  @IsString()
  STOLOTO_GOSLOTO_TOKEN?: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validated, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const messages = errors.map((error) => Object.values(error.constraints ?? {}).join(', ')).join('; ');
    throw new Error(`Некорректная конфигурация окружения: ${messages}`);
  }

  return validated;
}
