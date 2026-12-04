import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LotterySignalPayload, resolveTrafficLight, TrafficLight } from '@loto/shared';
import { Repository } from 'typeorm';
import { GamesService } from '../games/games.service';
import { CatalogLottery, LotteryCatalogService } from '../lotteries/lottery-catalog.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { UsersService } from '../users/users.service';
import { FcmPushService } from './fcm-push.service';
import { LotteryTrafficState } from './lottery-traffic-state.entity';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly gamesService: GamesService,
    private readonly realtime: RealtimeGateway,
    private readonly usersService: UsersService,
    private readonly catalog: LotteryCatalogService,
    private readonly fcm: FcmPushService,
    @InjectRepository(LotteryTrafficState)
    private readonly trafficStates: Repository<LotteryTrafficState>,
  ) {}

  async afterGamesIngested(): Promise<void> {
    this.realtime.emitGamesUpdated();
    await this.catalog.ensureRowsForGames();

    const ready = await this.catalog.getReadyCatalog();
    for (const lottery of ready) {
      const game = await this.gamesService.findByName(lottery.stolotoName);
      if (!game || game.superPrize === null) continue;

      const superPrize = Number(game.superPrize);
      if (Number.isNaN(superPrize)) continue;

      await this.emitPublicGreenTransition(lottery, superPrize);
    }

    await this.emitPersonalSignals(ready);
  }

  private async emitPublicGreenTransition(lottery: CatalogLottery, superPrize: number): Promise<void> {
    const current = resolveTrafficLight(superPrize, lottery.minThreshold, lottery.desiredThreshold);
    const previous = await this.trafficStates.findOne({
      where: { stolotoName: lottery.stolotoName },
    });
    const previousLight = previous?.trafficLight;

    await this.trafficStates.save({
      stolotoName: lottery.stolotoName,
      trafficLight: current,
    });

    if (!previousLight) {
      this.logger.debug(`Baseline светофора ${lottery.stolotoName}=${current}`);
      return;
    }

    if (previousLight !== TrafficLight.Green && current === TrafficLight.Green) {
      const payload: LotterySignalPayload = {
        kind: 'green',
        code: lottery.code,
        name: lottery.name,
        stolotoName: lottery.stolotoName,
        superPrize,
        minThreshold: lottery.minThreshold,
        desiredThreshold: lottery.desiredThreshold,
        trafficLight: current,
        source: 'public',
      };
      this.realtime.emitLotterySignalPublic(payload);
      this.logger.log(`Public green: ${lottery.name} (superPrize=${superPrize})`);
    }
  }

  private async emitPersonalSignals(ready: CatalogLottery[]): Promise<void> {
    await this.usersService.ensureDefaultsForAllUsers();
    const settings = await this.usersService.getSettingsForNotifications();
    if (settings.length === 0) return;

    const readyByCode = new Map(ready.map((l) => [l.code, l]));

    for (const setting of settings) {
      const lottery = readyByCode.get(setting.lotteryCode);
      if (!lottery) continue;

      const game = await this.gamesService.findByName(lottery.stolotoName);
      if (!game || game.superPrize === null) continue;

      const superPrize = Number(game.superPrize);
      if (Number.isNaN(superPrize)) continue;

      const current = resolveTrafficLight(superPrize, setting.minThreshold, setting.desiredThreshold);
      const previousLight = setting.lastTrafficLight;

      await this.usersService.updateLastTrafficLight(setting.id, current);

      if (!previousLight || previousLight === current) continue;

      if (current === TrafficLight.Green && setting.notifyGreen) {
        const payload: LotterySignalPayload = {
          kind: 'green',
          code: lottery.code,
          name: lottery.name,
          stolotoName: lottery.stolotoName,
          superPrize,
          minThreshold: setting.minThreshold,
          desiredThreshold: setting.desiredThreshold,
          trafficLight: current,
          source: 'user',
        };
        this.realtime.emitLotterySignalToUser(setting.userId, payload);
        await this.pushToUser(setting.userId, payload);
      }

      if (current === TrafficLight.Yellow && setting.notifyYellow) {
        const payload: LotterySignalPayload = {
          kind: 'yellow',
          code: lottery.code,
          name: lottery.name,
          stolotoName: lottery.stolotoName,
          superPrize,
          minThreshold: setting.minThreshold,
          desiredThreshold: setting.desiredThreshold,
          trafficLight: current,
          source: 'user',
        };
        this.realtime.emitLotterySignalToUser(setting.userId, payload);
        await this.pushToUser(setting.userId, payload);
      }
    }
  }

  private async pushToUser(userId: string, payload: LotterySignalPayload): Promise<void> {
    if (!this.fcm.isEnabled) return;
    const tokens = await this.usersService.getDeviceTokensForUser(userId);
    if (tokens.length === 0) return;
    const invalid = await this.fcm.sendLotterySignal(tokens, payload);
    if (invalid.length > 0) {
      await this.usersService.removeDeviceTokens(invalid);
      this.logger.debug(`Удалены невалидные FCM tokens: ${invalid.length}`);
    }
  }

  /** Тестовый push суперадмину: время запроса в Europe/Moscow. */
  async sendTestPush(userId: string): Promise<{ sent: number; requestedAtMsk: string }> {
    const requestedAtMsk = formatMskDateTime(new Date());
    const title = 'Тест Push';
    const body = `Запрос: ${requestedAtMsk} (МСК)`;

    if (!this.fcm.isEnabled) {
      throw new BadRequestException(
        'FCM не настроен на сервере (нет FCM_SERVICE_ACCOUNT_FILE / FCM_SERVICE_ACCOUNT_JSON). Смотрите логи api: «FCM готов».',
      );
    }

    const pushEnabled = await this.usersService.getPushEnabled(userId);
    if (!pushEnabled) {
      throw new BadRequestException('Сначала включите Push в профиле (тумблер на Android в native APK).');
    }

    const tokens = await this.usersService.listDeviceTokens(userId);
    if (tokens.length === 0) {
      throw new BadRequestException(
        'Нет зарегистрированных устройств. Включите Push в native APK (не Expo Go) — токен должен попасть в /device-tokens.',
      );
    }

    let invalid: string[];
    try {
      invalid = await this.fcm.sendNotification(tokens, title, body, {
        kind: 'test',
        requestedAtMsk,
      });
    } catch (error) {
      this.logger.error(`Тест Push: сбой FCM: ${error instanceof Error ? error.message : String(error)}`);
      throw new BadRequestException(`Не удалось отправить через FCM: ${error instanceof Error ? error.message : 'ошибка сервера'}`);
    }

    if (invalid.length > 0) {
      await this.usersService.removeDeviceTokens(invalid);
    }

    const sent = tokens.length - invalid.length;
    if (sent === 0) {
      throw new BadRequestException(
        'FCM отклонил все токены. Нужен native APK с google-services.json из того же Firebase-проекта, что и service account на сервере (в Expo Go токены чужие).',
      );
    }

    return { sent, requestedAtMsk };
  }
}

/** Дата/время в часовом поясе Москвы (+3), без рассинхрона с устройством. */
function formatMskDateTime(date: Date): string {
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}
