import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GamesModule } from '../games/games.module';
import { LotteryCatalogModule } from '../lotteries/lottery-catalog.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { UsersModule } from '../users/users.module';
import { FcmPushService } from './fcm-push.service';
import { LotteryTrafficState } from './lottery-traffic-state.entity';
import { NotificationsService } from './notifications.service';
import { PushTestController } from './push-test.controller';

@Module({
  imports: [TypeOrmModule.forFeature([LotteryTrafficState]), GamesModule, RealtimeModule, UsersModule, LotteryCatalogModule],
  controllers: [PushTestController],
  providers: [NotificationsService, FcmPushService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
