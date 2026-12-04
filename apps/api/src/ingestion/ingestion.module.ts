import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { GamesModule } from '../games/games.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { IngestionConfig } from './ingestion-config.entity';
import { IngestionConfigService } from './ingestion-config.service';
import { IngestionController } from './ingestion.controller';
import { IngestionScheduler } from './ingestion.scheduler';
import { IngestionService } from './ingestion.service';
import { StolotoClient } from './stoloto.client';

@Module({
  imports: [TypeOrmModule.forFeature([IngestionConfig]), GamesModule, AuthModule, NotificationsModule],
  controllers: [IngestionController],
  providers: [IngestionConfigService, StolotoClient, IngestionService, IngestionScheduler],
  exports: [IngestionService, IngestionConfigService],
})
export class IngestionModule {}
