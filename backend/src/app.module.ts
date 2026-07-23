import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { redisStore } from 'cache-manager-redis-yet';
import configuration from './config/configuration';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { LocationsModule } from './modules/locations/locations.module';
import { DisastersModule } from './modules/disasters/disasters.module';
import { WeatherModule } from './modules/weather/weather.module';
import { AlertsModule } from './modules/alerts/alerts.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AdminModule } from './modules/admin/admin.module';
import { AiModule } from './modules/ai/ai.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService): TypeOrmModuleOptions => {
        if (config.get<string>('database.type') === 'sqlite') {
          // Desktop mode: one local file, no separate database server to install/run.
          return {
            type: 'better-sqlite3',
            database: config.get<string>('database.sqlitePath')!,
            autoLoadEntities: true,
            synchronize: true,
          };
        }
        return {
          type: 'postgres',
          host: config.get<string>('database.host'),
          port: config.get<number>('database.port'),
          username: config.get<string>('database.username'),
          password: config.get<string>('database.password'),
          database: config.get<string>('database.database'),
          ssl: config.get<boolean>('database.ssl') ? { rejectUnauthorized: false } : false,
          autoLoadEntities: true,
          // Schema managed via migrations in production; convenient in local dev only.
          synchronize: config.get<string>('env') !== 'production',
        };
      },
    }),

    CacheModule.registerAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (config: ConfigService) =>
        config.get('redis.enabled')
          ? {
              store: await redisStore({
                socket: { host: config.get('redis.host'), port: config.get('redis.port') },
                password: config.get('redis.password'),
              }),
              ttl: 30_000, // default 30s - short-lived cache for hot, frequently-polled read endpoints
            }
          : { ttl: 30_000 }, // no REDIS_HOST configured - cache-manager's default in-memory store
    }),

    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            ttl: config.get<number>('throttle.ttl')! * 1000,
            limit: config.get<number>('throttle.limit')!,
          },
        ],
      }),
    }),

    ScheduleModule.forRoot(),

    AuthModule,
    UsersModule,
    LocationsModule,
    DisastersModule,
    WeatherModule,
    AlertsModule,
    NotificationsModule,
    AdminModule,
    AiModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {}
