import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { DisasterType } from '../../../common/enums/disaster-type.enum';
import { RiskLevel } from '../../../common/enums/risk-level.enum';
import { DisasterSource } from '../entities/disaster.entity';
import { DisasterProvider, NormalizedDisasterEvent } from './disaster-provider.interface';

interface EmscFeature {
  id: string;
  properties: {
    mag: number;
    time: string;
    flynn_region: string;
    unid: string;
    source_id: string;
  };
  geometry: { type: 'Point'; coordinates: [number, number, number] };
}

interface EmscFeed {
  features: EmscFeature[];
}

/**
 * European-Mediterranean Seismological Centre real-time seismicity feed.
 * Complements USGS with denser European/Mediterranean/global coverage; no API key required.
 */
@Injectable()
export class EmscProvider implements DisasterProvider {
  readonly source = DisasterSource.EMSC;
  private readonly logger = new Logger(EmscProvider.name);
  private readonly feedUrl =
    'https://www.seismicportal.eu/fdsnws/event/1/query?format=json&limit=100&minmag=3&orderby=time';

  constructor(private readonly http: HttpService) {}

  async fetchEvents(): Promise<NormalizedDisasterEvent[]> {
    try {
      const { data } = await firstValueFrom(this.http.get<EmscFeed>(this.feedUrl, { timeout: 10_000 }));
      return (data.features ?? []).map((feature) => {
        const [lng, lat] = feature.geometry.coordinates;
        const mag = feature.properties.mag ?? 0;
        return {
          source: this.source,
          externalId: feature.properties.unid ?? feature.id,
          type: DisasterType.EARTHQUAKE,
          title: `M${mag.toFixed(1)} earthquake - ${feature.properties.flynn_region}`,
          description: `Reported by EMSC. Region: ${feature.properties.flynn_region}.`,
          riskLevel: this.riskLevel(mag),
          magnitude: mag,
          lat,
          lng,
          radiusKm: this.impactRadiusKm(mag),
          region: feature.properties.flynn_region,
          sourceUrl: `https://www.seismicportal.eu/eventdetails.html?unid=${feature.properties.unid}`,
          eventTime: new Date(feature.properties.time),
          isActive: true,
          metadata: { agency: feature.properties.source_id },
        } satisfies NormalizedDisasterEvent;
      });
    } catch (err) {
      this.logger.warn(`EMSC fetch failed: ${(err as Error).message}`);
      return [];
    }
  }

  private riskLevel(mag: number): RiskLevel {
    if (mag >= 7) return RiskLevel.RED;
    if (mag >= 6) return RiskLevel.ORANGE;
    if (mag >= 5) return RiskLevel.YELLOW;
    return RiskLevel.GREEN;
  }

  private impactRadiusKm(mag: number): number {
    if (mag >= 8) return 500;
    if (mag >= 7) return 300;
    if (mag >= 6) return 150;
    if (mag >= 5) return 75;
    return 35;
  }
}
