import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../users/entities/user.entity';
import { DisastersService } from '../disasters/disasters.service';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../notifications/notifications.service';

@ApiTags('admin')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@UseGuards(RolesGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly disasters: DisastersService,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  @Get('stats')
  async stats() {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [totalUsers, activeUsers24h, activeDisasters, disastersByType, notificationsByStatus] =
      await Promise.all([
        this.users.count(),
        this.users.countActiveSince(since24h),
        this.disasters.countActive(),
        this.disasters.countByType(),
        this.notifications.countByStatus(),
      ]);

    return { totalUsers, activeUsers24h, activeDisasters, disastersByType, notificationsByStatus };
  }

  @Get('disasters')
  activeDisasters() {
    return this.disasters.findActive({});
  }

  @Get('notifications/logs')
  notificationLogs(@Query('limit') limit?: string) {
    return this.notifications.recent(limit ? parseInt(limit, 10) : 100);
  }

  @Get('health')
  async health() {
    let database: 'up' | 'down' = 'down';
    const startedAt = Date.now();
    try {
      await this.dataSource.query('SELECT 1');
      database = 'up';
    } catch {
      database = 'down';
    }

    return {
      status: database === 'up' ? 'ok' : 'degraded',
      database,
      dbLatencyMs: Date.now() - startedAt,
      uptimeSeconds: Math.round(process.uptime()),
      memory: process.memoryUsage(),
      timestamp: new Date().toISOString(),
    };
  }
}
