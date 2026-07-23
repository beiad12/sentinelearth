import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { DisasterType } from '../../../common/enums/disaster-type.enum';
import { RiskLevel } from '../../../common/enums/risk-level.enum';
import { DisasterSource } from '../entities/disaster.entity';
import { DisasterProvider, NormalizedDisasterEvent } from './disaster-provider.interface';

interface UsgsFeature {
  id: string;
  properties: {
    mag: number | null;
    place: string;
    time: number;
    updated: number;
    url: string;
    title: string;
    tsunami: 0 | 1;
    alert: 'green' | 'yellow' | 'orange' | 'red' | null;
    status: string;
    type: string;
  };
  geometry: { type: 'Point'; coordinates: [number, number, number] };
}

interface UsgsFeed {
  features: UsgsFeature[];
}

/** USGS Earthquake Hazards Program - real-time GeoJSON feed, no API key required. */
@Injectable()
export class UsgsProvider implements DisasterProvider {
  readonly source = DisasterSource.USGS;
  private readonly logger = new Logger(UsgsProvider.name);
  // All earthquakes M2.5+ in the last day - a reasonable balance of signal vs. volume.
  private readonly feedUrl = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson';

  constructor(private readonly http: HttpService) {}

  async fetchEvents(): Promise<NormalizedDisasterEvent[]> {
    try {
      const { data } = await firstValueFrom(this.http.get<UsgsFeed>(this.feedUrl, { timeout: 10_000 }));
      const events: NormalizedDisasterEvent[] = [];

      for (const feature of data.features ?? []) {
        const [lng, lat] = feature.geometry.coordinates;
        const mag = feature.properties.mag ?? 0;

        events.push({
          source: this.source,
          externalId: feature.id,
          type: DisasterType.EARTHQUAKE,
          title: feature.properties.title,
          description: `Magnitude ${mag} earthquake - ${feature.properties.place}`,
          riskLevel: this.riskLevel(feature.properties.alert, mag),
          magnitude: mag,
          lat,
          lng,
          radiusKm: this.impactRadiusKm(mag),
          sourceUrl: feature.properties.url,
          eventTime: new Date(feature.properties.time),
          isActive: true,
          metadata: { tsunamiWarning: feature.properties.tsunami === 1, status: feature.properties.status },
        });

        if (feature.properties.tsunami === 1) {
          events.push({
            source: this.source,
            externalId: `${feature.id}-tsunami`,
            type: DisasterType.TSUNAMI,
            title: `Tsunami risk following M${mag} earthquake - ${feature.properties.place}`,
            description:
              'USGS flagged this earthquake as having tsunami potential. Follow official tsunami warning centers for coastal guidance.',
            riskLevel: RiskLevel.RED,
            magnitude: mag,
            lat,
            lng,
            radiusKm: this.impactRadiusKm(mag) * 4,
            sourceUrl: feature.properties.url,
            eventTime: new Date(feature.properties.time),
            isActive: true,
            metadata: { derivedFromEarthquake: feature.id },
          });
        }
      }

      return events;
    } catch (err) {
      this.logger.warn(`USGS fetch failed: ${(err as Error).message}`);
      return [];
    }
  }

  private riskLevel(alert: string | null, mag: number): RiskLevel {
    switch (alert) {
      case 'red':
        return RiskLevel.RED;
      case 'orange':
        return RiskLevel.ORANGE;
      case 'yellow':
        return RiskLevel.YELLOW;
      case 'green':
        return RiskLevel.GREEN;
      default:
        // No PAGER alert issued (common for smaller/remote quakes) - fall back to magnitude.
        if (mag >= 7) return RiskLevel.RED;
        if (mag >= 6) return RiskLevel.ORANGE;
        if (mag >= 5) return RiskLevel.YELLOW;
        return RiskLevel.GREEN;
    }
  }

  /** Rough felt-impact radius by magnitude; not a scientific ground-motion model. */
  private impactRadiusKm(mag: number): number {
    if (mag >= 8) return 500;
    if (mag >= 7) return 300;
    if (mag >= 6) return 150;
    if (mag >= 5) return 75;
    return 35;
  }
}
