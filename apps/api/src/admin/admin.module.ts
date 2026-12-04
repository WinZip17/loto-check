import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { LotteryCatalogModule } from '../lotteries/lottery-catalog.module';
import { UsersModule } from '../users/users.module';
import { AdminController } from './admin.controller';

@Module({
  imports: [UsersModule, LotteryCatalogModule, AuthModule],
  controllers: [AdminController],
})
export class AdminModule {}
