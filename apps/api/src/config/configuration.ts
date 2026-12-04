import { DEFAULT_STOLOTO_GOSLOTO_PARTNER } from '@loto/shared';

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
}

export default () => {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  return {
    nodeEnv,
    port: Number(process.env.PORT ?? 3000),
    database: {
      host: process.env.DATABASE_HOST,
      port: Number(process.env.DATABASE_PORT ?? 5432),
      username: process.env.DATABASE_USER,
      password: process.env.DATABASE_PASSWORD,
      name: process.env.DATABASE_NAME,
      /** По умолчанию true только в development; на демо-VPS можно TYPEORM_SYNCHRONIZE=true */
      synchronize: parseBool(process.env.TYPEORM_SYNCHRONIZE, nodeEnv === 'development'),
    },
    jwt: {
      secret: process.env.JWT_SECRET,
      expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
    },
    fcm: {
      /** Путь к JSON service account (предпочтительно в Docker). */
      serviceAccountFile: process.env.FCM_SERVICE_ACCOUNT_FILE ?? '',
      /** JSON строка service account (хрупко в .env из‑за private_key). */
      serviceAccountJson: process.env.FCM_SERVICE_ACCOUNT_JSON ?? '',
    },
    stoloto: {
      /**
       * Публичный partner-id веб-клиента Столото.
       * Без него QRATOR часто отвечает 403 на локальных IP (не только VPS).
       */
      goslotoPartner: process.env.STOLOTO_GOSLOTO_PARTNER?.trim() || DEFAULT_STOLOTO_GOSLOTO_PARTNER,
      /** Опциональный токен сессии; для info-new / time-to-draw не обязателен. */
      goslotoToken: process.env.STOLOTO_GOSLOTO_TOKEN?.trim() || '',
    },
  };
};
