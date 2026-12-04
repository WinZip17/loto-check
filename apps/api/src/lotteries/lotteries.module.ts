import { Module, forwardRef } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GamesModule } from '../games/games.module';
import { UsersModule } from '../users/users.module';
import { LotteryCatalogModule } from './lottery-catalog.module';
import { LotteriesController } from './lotteries.controller';
import { LotteriesService } from './lotteries.service';

@Module({
  imports: [GamesModule, forwardRef(() => UsersModule), AuthModule, LotteryCatalogModule],
  controllers: [LotteriesController],
  providers: [LotteriesService],
  exports: [LotteriesService, LotteryCatalogModule],
})
export class LotteriesModule {}
