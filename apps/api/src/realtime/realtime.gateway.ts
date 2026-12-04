import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ConnectedSocket, OnGatewayConnection, OnGatewayDisconnect, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { LotterySignalPayload, SocketEvents, SocketRooms } from '@loto/shared';
import { Server, Socket } from 'socket.io';
import { AccessTokenPayload } from '../auth/strategies/jwt.strategy';

type HandshakeAuth = {
  token?: string;
};

@WebSocketGateway({
  cors: { origin: true, credentials: true },
})
@Injectable()
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  handleConnection(@ConnectedSocket() client: Socket): void {
    client.join(SocketRooms.Public);

    const userId = this.tryResolveUserId(client);
    if (userId) {
      void client.join(SocketRooms.user(userId));
      this.logger.debug(`Socket ${client.id} → public + user:${userId}`);
    } else {
      this.logger.debug(`Socket ${client.id} → public (гость)`);
    }
  }

  handleDisconnect(@ConnectedSocket() client: Socket): void {
    this.logger.debug(`Socket disconnected: ${client.id}`);
  }

  /** После успешного ingestion info-new — без тела. */
  emitGamesUpdated(): void {
    this.server.to(SocketRooms.Public).emit(SocketEvents.GamesUpdated);
  }

  /**
   * Публичный сигнал (гости). Авторизованные клиенты игнорируют source=public.
   */
  emitLotterySignalPublic(payload: LotterySignalPayload): void {
    this.server.to(SocketRooms.Public).emit(SocketEvents.LotterySignal, payload);
  }

  /** Персональный сигнал в комнату user:{id}. */
  emitLotterySignalToUser(userId: string, payload: LotterySignalPayload): void {
    this.server.to(SocketRooms.user(userId)).emit(SocketEvents.LotterySignal, payload);
  }

  /** @deprecated используйте emitLotterySignalPublic */
  emitLotterySignal(payload: LotterySignalPayload): void {
    this.emitLotterySignalPublic(payload);
  }

  private tryResolveUserId(client: Socket): string | null {
    const auth = client.handshake.auth as HandshakeAuth;
    const header = client.handshake.headers.authorization;
    const raw = auth?.token ?? (typeof header === 'string' && header.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined);

    if (!raw) {
      return null;
    }

    try {
      const payload = this.jwtService.verify<AccessTokenPayload>(raw, {
        secret: this.configService.getOrThrow<string>('jwt.secret'),
      });
      return payload.sub;
    } catch {
      this.logger.warn(`Socket ${client.id}: невалидный JWT, остаётся гостем`);
      return null;
    }
  }
}
