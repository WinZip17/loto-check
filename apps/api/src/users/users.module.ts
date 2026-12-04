import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GamesModule } from '../games/games.module';
import { LotteryCatalogModule } from '../lotteries/lottery-catalog.module';
import { UserLotterySetting } from './user-lottery-setting.entity';
import { UserDeviceToken } from './user-device-token.entity';
import { User } from './user.entity';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserLotterySetting, UserDeviceToken]), GamesModule, forwardRef(() => LotteryCatalogModule)],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
