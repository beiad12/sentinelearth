import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertsModule } from '../alerts/alerts.module';
import { Disaster } from './entities/disaster.entity';
import { DisastersController } from './disasters.controller';
import { DisastersService } from './disasters.service';
import { DisasterIngestionScheduler } from './disaster-ingestion.scheduler';
import { UsgsProvider } from './providers/usgs.provider';
import { EmscProvider } from './providers/emsc.provider';
import { NwsProvider } from './providers/nws.provider';
import { GdacsProvider } from './providers/gdacs.provider';
import { FirmsProvider } from './providers/firms.provider';

@Module({
  imports: [TypeOrmModule.forFeature([Disaster]), HttpModule, AlertsModule],
  controllers: [DisastersController],
  providers: [
    DisastersService,
    DisasterIngestionScheduler,
    UsgsProvider,
    EmscProvider,
    NwsProvider,
    GdacsProvider,
    FirmsProvider,
  ],
  exports: [DisastersService],
})
export class DisastersModule {}
