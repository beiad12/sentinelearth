import { Module } from '@nestjs/common';
import { DisastersModule } from '../disasters/disasters.module';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AdminController } from './admin.controller';

@Module({
  imports: [DisastersModule, UsersModule, NotificationsModule],
  controllers: [AdminController],
})
export class AdminModule {}
