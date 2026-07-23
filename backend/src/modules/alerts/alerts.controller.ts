import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { DisasterType } from '../../common/enums/disaster-type.enum';
import { AlertsService } from './alerts.service';

@ApiTags('alerts')
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  /** Utility for the mobile app to render "estimated arrival" without duplicating the speed table client-side. */
  @Public()
  @Get('eta')
  eta(@Query('type') type: DisasterType, @Query('distanceKm') distanceKm: string) {
    const etaMinutes = this.alerts.estimateArrivalMinutes(type, parseFloat(distanceKm));
    return { etaMinutes };
  }
}
