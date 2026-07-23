import { Injectable, Logger } from '@nestjs/common';
import { distanceKm } from '../../common/utils/geo.util';
import { DisasterType } from '../../common/enums/disaster-type.enum';
import { RiskLevel } from '../../common/enums/risk-level.enum';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Disaster } from '../disasters/entities/disaster.entity';

/**
 * Rough average onward-travel speeds (km/h) used only to give users a ballpark
 * "estimated time to reach you" for fast-moving hazards. Not a scientific forecast -
 * always framed to the user as an estimate, and only ever derived from the
 * official event data already ingested (never a prediction of a future event).
 */
const AVERAGE_SPEED_KMH: Partial<Record<DisasterType, number>> = {
  [DisasterType.TSUNAMI]: 500, // open-ocean wave speed; slows sharply near coast
  [DisasterType.HURRICANE]: 20,
  [DisasterType.CYCLONE]: 20,
  [DisasterType.TORNADO]: 40,
  [DisasterType.SEVERE_THUNDERSTORM]: 35,
  [DisasterType.WILDFIRE]: 6,
};

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
  ) {}

  /** For each newly-ingested disaster, finds subscribed nearby users and queues a push notification. */
  async dispatchForNewDisasters(disasters: Disaster[]): Promise<void> {
    for (const disaster of disasters) {
      try {
        await this.dispatchOne(disaster);
      } catch (err) {
        this.logger.error(`Failed dispatching alerts for disaster ${disaster.id}: ${(err as Error).message}`);
      }
    }
  }

  private async dispatchOne(disaster: Disaster): Promise<void> {
    const candidates = await this.users.findAlertCandidates(disaster.type);
    const inRange = candidates.filter((user) => {
      const distance = distanceKm(user.lastLat!, user.lastLng!, disaster.lat, disaster.lng);
      return distance <= user.notificationRadiusKm;
    });

    if (inRange.length === 0) return;
    this.logger.log(`Dispatching "${disaster.title}" to ${inRange.length} nearby user(s)`);

    await Promise.all(
      inRange.map((user) => {
        const distance = Math.round(distanceKm(user.lastLat!, user.lastLng!, disaster.lat, disaster.lng));
        const etaMinutes = this.estimateArrivalMinutes(disaster.type, distance);
        const critical = disaster.riskLevel === RiskLevel.RED || distance <= disaster.radiusKm;

        return this.notifications.queue({
          userId: user.id,
          fcmToken: user.fcmToken,
          critical,
          disasterId: disaster.id,
          title: `${critical ? '⚠ ' : ''}${disaster.title}`,
          body: this.buildBody(disaster, distance, etaMinutes),
          data: { disasterId: disaster.id, type: disaster.type, riskLevel: disaster.riskLevel },
        });
      }),
    );
  }

  private buildBody(disaster: Disaster, distanceKmValue: number, etaMinutes: number | null): string {
    const parts = [`${distanceKmValue} km from your location.`];
    if (etaMinutes !== null) {
      parts.push(`Estimated arrival: ~${this.formatMinutes(etaMinutes)}.`);
    }
    parts.push('Open SentinelEarth for safety guidance.');
    return parts.join(' ');
  }

  private formatMinutes(minutes: number): string {
    if (minutes < 60) return `${Math.round(minutes)} min`;
    return `${(minutes / 60).toFixed(1)} h`;
  }

  /** Null when the hazard type has no meaningful "travel speed" (e.g. an earthquake already happened everywhere it will). */
  estimateArrivalMinutes(type: DisasterType, distanceKmValue: number): number | null {
    const speed = AVERAGE_SPEED_KMH[type];
    if (!speed) return null;
    return (distanceKmValue / speed) * 60;
  }
}
