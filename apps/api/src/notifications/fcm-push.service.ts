import { createPrivateKey, createSign, type KeyObject } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { LotterySignalPayload } from '@loto/shared';
import { TRAFFIC_SLOGANS } from './push-copy';

type ServiceAccount = {
  project_id: string;
  client_email: string;
  private_key: string;
};

/** Склеить/перенести base64 PEM — чинит типичную порчу из .env (слипшиеся строки). */
function normalizePrivateKeyPem(pem: string): string {
  const key = pem.replace(/\\n/g, '\n').replace(/\r\n/g, '\n').trim();
  const begin = key.match(/-----BEGIN [^-]+-----/);
  const end = key.match(/-----END [^-]+-----/);
  if (!begin || !end) {
    return key;
  }
  const startIdx = key.indexOf(begin[0]) + begin[0].length;
  const endIdx = key.indexOf(end[0]);
  if (endIdx <= startIdx) {
    return key;
  }
  const body = key.slice(startIdx, endIdx).replace(/\s+/g, '');
  const lines = body.match(/.{1,64}/g) ?? [];
  return `${begin[0]}\n${lines.join('\n')}\n${end[0]}\n`;
}

@Injectable()
export class FcmPushService implements OnModuleInit {
  private readonly logger = new Logger(FcmPushService.name);
  private account: ServiceAccount | null = null;
  private privateKey: KeyObject | null = null;
  private cachedToken: { value: string; expiresAtMs: number } | null = null;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    const raw = this.readServiceAccountRaw();
    if (!raw) {
      this.logger.warn('FCM не настроен (нет FCM_SERVICE_ACCOUNT_FILE и FCM_SERVICE_ACCOUNT_JSON) — push пропускаются');
      return;
    }

    try {
      const parsed = JSON.parse(raw) as ServiceAccount;
      if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
        throw new Error('нужны project_id, client_email, private_key');
      }
      const private_key = normalizePrivateKeyPem(parsed.private_key);
      this.privateKey = createPrivateKey(private_key);
      this.account = { ...parsed, private_key };
      this.logger.log(`FCM готов (project=${parsed.project_id})`);
    } catch (error) {
      this.account = null;
      this.privateKey = null;
      this.logger.error(`Не удалось инициализировать FCM: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  get isEnabled(): boolean {
    return this.account != null && this.privateKey != null;
  }

  async sendLotterySignal(tokens: string[], payload: LotterySignalPayload): Promise<string[]> {
    if (!this.account || !this.privateKey || tokens.length === 0) return [];

    const slogan = TRAFFIC_SLOGANS[payload.kind] ?? payload.kind;
    const title = payload.kind === 'green' ? 'Зелёный сигнал' : 'Жёлтый сигнал';
    const body = `${payload.name}: ${slogan}`;

    try {
      return await this.sendToTokens(tokens, title, body, {
        kind: payload.kind,
        code: payload.code,
        stolotoName: payload.stolotoName,
        source: payload.source,
      });
    } catch (error) {
      this.logger.error(`FCM lottery push skipped: ${error instanceof Error ? error.message : String(error)}`);
      return [];
    }
  }

  /** Произвольное notification+data на список FCM tokens. Возвращает невалидные токены. */
  async sendNotification(tokens: string[], title: string, body: string, data: Record<string, string> = {}): Promise<string[]> {
    if (!this.account || !this.privateKey || tokens.length === 0) return [];
    return this.sendToTokens(tokens, title, body, data);
  }

  private async sendToTokens(tokens: string[], title: string, body: string, data: Record<string, string>): Promise<string[]> {
    if (!this.account || !this.privateKey) return [];

    const invalid: string[] = [];

    let accessToken: string;
    try {
      accessToken = await this.getAccessToken();
    } catch (error) {
      this.logger.error(`FCM OAuth failed: ${error instanceof Error ? error.message : String(error)}`);
      throw error instanceof Error ? error : new Error(String(error));
    }

    const url = `https://fcm.googleapis.com/v1/projects/${this.account.project_id}/messages:send`;

    await Promise.all(
      tokens.map(async (token) => {
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json; charset=UTF-8',
            },
            body: JSON.stringify({
              message: {
                token,
                notification: { title, body },
                data,
                android: {
                  priority: 'HIGH',
                  notification: {
                    channelId: 'lottery_signals',
                    notificationPriority: 'PRIORITY_HIGH',
                  },
                },
              },
            }),
          });

          if (res.ok) return;

          const text = await res.text();
          if (text.includes('UNREGISTERED') || text.includes('INVALID_ARGUMENT') || text.includes('NOT_FOUND') || res.status === 404) {
            invalid.push(token);
          } else {
            this.logger.warn(`FCM send failed …${token.slice(-8)}: ${res.status} ${text.slice(0, 200)}`);
          }
        } catch (error) {
          this.logger.warn(`FCM network error …${token.slice(-8)}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }),
    );

    return invalid;
  }

  private readServiceAccountRaw(): string | null {
    const filePath = this.config.get<string>('fcm.serviceAccountFile')?.trim();
    if (filePath) {
      try {
        return readFileSync(filePath, 'utf8');
      } catch (error) {
        this.logger.error(`Не удалось прочитать FCM_SERVICE_ACCOUNT_FILE=${filePath}: ${error instanceof Error ? error.message : String(error)}`);
        return null;
      }
    }

    const json = this.config.get<string>('fcm.serviceAccountJson')?.trim();
    return json || null;
  }

  private async getAccessToken(): Promise<string> {
    if (!this.account || !this.privateKey) throw new Error('FCM not configured');
    const now = Date.now();
    if (this.cachedToken && this.cachedToken.expiresAtMs > now + 60_000) {
      return this.cachedToken.value;
    }

    const iat = Math.floor(now / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claimSet = Buffer.from(
      JSON.stringify({
        iss: this.account.client_email,
        scope: 'https://www.googleapis.com/auth/firebase.messaging',
        aud: 'https://oauth2.googleapis.com/token',
        iat,
        exp: iat + 3600,
      }),
    ).toString('base64url');

    const signer = createSign('RSA-SHA256');
    signer.update(`${header}.${claimSet}`);
    signer.end();
    const signature = signer.sign(this.privateKey).toString('base64url');
    const assertion = `${header}.${claimSet}.${signature}`;

    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });

    if (!res.ok) {
      throw new Error(`token endpoint ${res.status}: ${(await res.text()).slice(0, 300)}`);
    }

    const data = (await res.json()) as { access_token: string; expires_in?: number };
    this.cachedToken = {
      value: data.access_token,
      expiresAtMs: now + (data.expires_in ?? 3600) * 1000,
    };
    return data.access_token;
  }
}
