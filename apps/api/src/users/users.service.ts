import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DEFAULT_HIDDEN_ON_HOME,
  DEFAULT_NOTIFY_GREEN,
  DEFAULT_NOTIFY_YELLOW,
  resolveTrafficLight,
  TrafficLight,
  UserRole,
  validateUserLotteryThresholds,
} from '@loto/shared';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { GamesService } from '../games/games.service';
import { LotteryCatalogService } from '../lotteries/lottery-catalog.service';
import { ChangePasswordDto, UpdateUserLotterySettingsDto, UserLotterySettingResponseDto } from './dto/user-profile.dto';
import { UserDeviceToken } from './user-device-token.entity';
import { UserLotterySetting } from './user-lottery-setting.entity';
import { User } from './user.entity';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(UserLotterySetting)
    private readonly settingsRepository: Repository<UserLotterySetting>,
    @InjectRepository(UserDeviceToken)
    private readonly deviceTokensRepository: Repository<UserDeviceToken>,
    private readonly gamesService: GamesService,
    private readonly catalog: LotteryCatalogService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.migrateLegacyLotteryCodes();
  }

  /** Старые code (proshe-chem-…, rapido-start) → stolotoName. */
  private async migrateLegacyLotteryCodes(): Promise<void> {
    const map = this.catalog.getLegacyCodeMap();
    const rows = await this.settingsRepository.find();
    for (const row of rows) {
      const next = map[row.lotteryCode];
      if (!next || next === row.lotteryCode) continue;
      const clash = await this.settingsRepository.findOne({
        where: { userId: row.userId, lotteryCode: next },
      });
      if (clash) {
        await this.settingsRepository.remove(row);
        continue;
      }
      row.lotteryCode = next;
      await this.settingsRepository.save(row);
    }
  }

  async create(email: string, password: string, role: UserRole = UserRole.User): Promise<User> {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await this.usersRepository.findOne({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new ConflictException('Пользователь с таким email уже зарегистрирован');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = this.usersRepository.create({
      email: normalizedEmail,
      passwordHash,
      role,
      isBlocked: false,
    });

    const saved = await this.usersRepository.save(user);
    await this.ensureDefaultLotterySettings(saved.id);
    return saved;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email: email.trim().toLowerCase() },
    });
  }

  async findByIdOrFail(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }
    return user;
  }

  async validatePassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.passwordHash);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    if (dto.newPassword.length < 8) {
      throw new BadRequestException('Пароль должен содержать минимум 8 символов');
    }
    if (dto.newPassword !== dto.newPasswordConfirm) {
      throw new BadRequestException('Новый пароль и подтверждение не совпадают');
    }

    const user = await this.findByIdOrFail(userId);
    const ok = await this.validatePassword(user, dto.currentPassword);
    if (!ok) {
      throw new UnauthorizedException('Неверный текущий пароль');
    }

    user.passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    await this.usersRepository.save(user);
  }

  async ensureDefaultLotterySettings(userId: string): Promise<void> {
    const ready = await this.catalog.getReadyCatalog();
    for (const lottery of ready) {
      const existing = await this.settingsRepository.findOne({
        where: { userId, lotteryCode: lottery.code },
      });
      if (existing) continue;
      await this.settingsRepository.save(
        this.settingsRepository.create({
          userId,
          lotteryCode: lottery.code,
          minThreshold: lottery.minThreshold,
          desiredThreshold: lottery.desiredThreshold,
          notifyYellow: DEFAULT_NOTIFY_YELLOW,
          notifyGreen: DEFAULT_NOTIFY_GREEN,
          hiddenOnHome: DEFAULT_HIDDEN_ON_HOME,
          lastTrafficLight: null,
        }),
      );
    }
  }

  async ensureDefaultsForAllUsers(): Promise<void> {
    const users = await this.usersRepository.find({ select: ['id'] });
    for (const user of users) {
      await this.ensureDefaultLotterySettings(user.id);
    }
  }

  async getLotterySettings(userId: string): Promise<UserLotterySettingResponseDto[]> {
    await this.ensureDefaultLotterySettings(userId);
    const rows = await this.settingsRepository.find({ where: { userId } });
    const byCode = new Map(rows.map((r) => [r.lotteryCode, r]));
    const ready = await this.catalog.getReadyCatalog();

    return ready.map((lottery) => {
      const row = byCode.get(lottery.code);
      return {
        lotteryCode: lottery.code,
        name: lottery.name,
        stolotoName: lottery.stolotoName,
        absoluteMinPrize: lottery.absoluteMinPrize,
        minThreshold: row?.minThreshold ?? lottery.minThreshold,
        desiredThreshold: row?.desiredThreshold ?? lottery.desiredThreshold,
        defaultMinThreshold: lottery.minThreshold,
        defaultDesiredThreshold: lottery.desiredThreshold,
        notifyYellow: row?.notifyYellow ?? DEFAULT_NOTIFY_YELLOW,
        notifyGreen: row?.notifyGreen ?? DEFAULT_NOTIFY_GREEN,
        hiddenOnHome: row?.hiddenOnHome ?? DEFAULT_HIDDEN_ON_HOME,
      };
    });
  }

  async saveLotterySettings(userId: string, dto: UpdateUserLotterySettingsDto): Promise<UserLotterySettingResponseDto[]> {
    await this.ensureDefaultLotterySettings(userId);
    const ready = await this.catalog.getReadyCatalog();
    const readyByCode = new Map(ready.map((l) => [l.code, l]));

    for (const item of dto.items) {
      const lottery = readyByCode.get(item.lotteryCode);
      if (!lottery) {
        throw new BadRequestException(`Неизвестная или неготовая лотерея: ${item.lotteryCode}`);
      }
      const error = validateUserLotteryThresholds({
        absoluteMinPrize: lottery.absoluteMinPrize,
        minThreshold: item.minThreshold,
        desiredThreshold: item.desiredThreshold,
      });
      if (error) {
        throw new BadRequestException(`${lottery.name}: ${error}`);
      }
    }

    for (const item of dto.items) {
      const lottery = readyByCode.get(item.lotteryCode)!;
      let row = await this.settingsRepository.findOne({
        where: { userId, lotteryCode: item.lotteryCode },
      });
      if (!row) {
        row = this.settingsRepository.create({
          userId,
          lotteryCode: item.lotteryCode,
        });
      }

      row.minThreshold = item.minThreshold;
      row.desiredThreshold = item.desiredThreshold;
      row.notifyYellow = item.notifyYellow;
      row.notifyGreen = item.notifyGreen;
      row.hiddenOnHome = item.hiddenOnHome;

      const game = await this.gamesService.findByName(lottery.stolotoName);
      if (game?.superPrize != null) {
        const superPrize = Number(game.superPrize);
        row.lastTrafficLight = Number.isNaN(superPrize) ? null : resolveTrafficLight(superPrize, item.minThreshold, item.desiredThreshold);
      } else {
        row.lastTrafficLight = null;
      }

      await this.settingsRepository.save(row);
    }

    return this.getLotterySettings(userId);
  }

  async getSettingsForNotifications(): Promise<UserLotterySetting[]> {
    return this.settingsRepository.find();
  }

  async updateLastTrafficLight(id: string, light: TrafficLight): Promise<void> {
    await this.settingsRepository.update({ id }, { lastTrafficLight: light });
  }

  async getPushEnabled(userId: string): Promise<boolean> {
    const user = await this.findByIdOrFail(userId);
    return user.pushEnabled;
  }

  async setPushEnabled(userId: string, pushEnabled: boolean): Promise<boolean> {
    const user = await this.findByIdOrFail(userId);
    user.pushEnabled = pushEnabled;
    await this.usersRepository.save(user);
    if (!pushEnabled) {
      await this.deviceTokensRepository.delete({ userId });
    }
    return user.pushEnabled;
  }

  async getOddsBudgetRub(userId: string): Promise<number> {
    const user = await this.findByIdOrFail(userId);
    return user.oddsBudgetRub;
  }

  async setOddsBudgetRub(userId: string, oddsBudgetRub: number): Promise<number> {
    const user = await this.findByIdOrFail(userId);
    user.oddsBudgetRub = oddsBudgetRub;
    await this.usersRepository.save(user);
    return user.oddsBudgetRub;
  }

  async registerDeviceToken(userId: string, token: string, platform: 'android'): Promise<void> {
    const user = await this.findByIdOrFail(userId);
    if (!user.pushEnabled) {
      throw new BadRequestException('Сначала включите push в профиле');
    }

    const existing = await this.deviceTokensRepository.findOne({ where: { token } });
    if (existing) {
      existing.userId = userId;
      existing.platform = platform;
      await this.deviceTokensRepository.save(existing);
      return;
    }

    await this.deviceTokensRepository.save(
      this.deviceTokensRepository.create({
        userId,
        token,
        platform,
      }),
    );
  }

  async unregisterDeviceToken(userId: string, token: string): Promise<void> {
    await this.deviceTokensRepository.delete({ userId, token });
  }

  async getDeviceTokensForUser(userId: string): Promise<string[]> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user?.pushEnabled) return [];
    return this.listDeviceTokens(userId);
  }

  /** Все FCM tokens пользователя (без проверки pushEnabled) — для диагностики / тест-push. */
  async listDeviceTokens(userId: string): Promise<string[]> {
    const rows = await this.deviceTokensRepository.find({ where: { userId } });
    return rows.map((r) => r.token);
  }

  async removeDeviceTokens(tokens: string[]): Promise<void> {
    if (tokens.length === 0) return;
    await this.deviceTokensRepository.createQueryBuilder().delete().where('token IN (:...tokens)', { tokens }).execute();
  }

  async getEffectiveThresholds(userId: string, lotteryCode: string): Promise<{ minThreshold: number; desiredThreshold: number }> {
    const lottery = await this.catalog.findReadyByCode(lotteryCode);
    if (!lottery) {
      throw new NotFoundException(`Лотерея ${lotteryCode} не найдена`);
    }
    const row = await this.settingsRepository.findOne({ where: { userId, lotteryCode: lottery.code } });
    if (!row) {
      return {
        minThreshold: lottery.minThreshold,
        desiredThreshold: lottery.desiredThreshold,
      };
    }
    return {
      minThreshold: row.minThreshold,
      desiredThreshold: row.desiredThreshold,
    };
  }

  async listUsers(): Promise<User[]> {
    return this.usersRepository.find({ order: { createdAt: 'DESC' } });
  }

  async setBlocked(targetId: string, isBlocked: boolean, actor: User): Promise<User> {
    const target = await this.findByIdOrFail(targetId);
    if (target.role === UserRole.Admin || target.role === UserRole.SuperAdmin) {
      throw new BadRequestException('Нельзя блокировать администраторов');
    }
    if (actor.role !== UserRole.Admin && actor.role !== UserRole.SuperAdmin) {
      throw new ForbiddenException('Недостаточно прав');
    }
    target.isBlocked = isBlocked;
    return this.usersRepository.save(target);
  }

  async updateBySuperAdmin(targetId: string, patch: { email?: string; role?: UserRole }, actorId: string): Promise<User> {
    const target = await this.findByIdOrFail(targetId);

    if (patch.email !== undefined) {
      const normalized = patch.email.trim().toLowerCase();
      if (!normalized) {
        throw new BadRequestException('Email не может быть пустым');
      }
      const existing = await this.findByEmail(normalized);
      if (existing && existing.id !== targetId) {
        throw new ConflictException('Пользователь с таким email уже зарегистрирован');
      }
      target.email = normalized;
    }

    if (patch.role !== undefined) {
      if (target.id === actorId && patch.role !== UserRole.SuperAdmin) {
        throw new BadRequestException('Нельзя снять с себя роль супер-администратора');
      }
      target.role = patch.role;
    }

    return this.usersRepository.save(target);
  }

  async deleteBySuperAdmin(targetId: string, actorId: string): Promise<void> {
    if (targetId === actorId) {
      throw new BadRequestException('Нельзя удалить самого себя');
    }
    const target = await this.findByIdOrFail(targetId);
    await this.usersRepository.remove(target);
  }
}
