import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GamesModule } from '../games/games.module';
import { LotteryCatalogService } from './lottery-catalog.service';
import { LotteryConfig } from './lottery-config.entity';

@Module({
  imports: [TypeOrmModule.forFeature([LotteryConfig]), GamesModule],
  providers: [LotteryCatalogService],
  exports: [LotteryCatalogService],
})
export class LotteryCatalogModule {}
