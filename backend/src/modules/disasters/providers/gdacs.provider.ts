import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { DisasterType } from '../../../common/enums/disaster-type.enum';
import { RiskLevel } from '../../../common/enums/risk-level.enum';
import { DisasterSource } from '../entities/disaster.entity';
import { DisasterProvider, NormalizedDisasterEvent } from './disaster-provider.interface';

interface GdacsFeature {
  properties: {
    eventid: number;
    eventtype: 'EQ' | 'TC' | 'FL' | 'VO' | 'DR' | 'WF' | 'TS';
    alertlevel: 'Green' | 'Orange' | 'Red';
    name: string;
    htmldescription?: string;
    country: string;
    fromdate: string;
    todate: string;
    severitydata?: { severity: number; severitytext: string };
    url?: { report?: string };
    iso3?: string;
  };
  geometry: { type: 'Point'; coordinates: [number, number] };
}

interface GdacsFeed {
  features: GdacsFeature[];
}

const EVENT_TYPE_MAP: Partial<Record<GdacsFeature['properties']['eventtype'], DisasterType>> = {
  EQ: DisasterType.EARTHQUAKE,
  TC: DisasterType.CYCLONE,
  FL: DisasterType.FLOOD,
  VO: DisasterType.VOLCANO,
  WF: DisasterType.WILDFIRE,
  TS: DisasterType.TSUNAMI,
};

/**
 * Global Disaster Alert and Coordination System (UN OCHA / EC Joint Research Centre) -
 * multi-hazard alert feed with harmonized Green/Orange/Red severity, no API key required.
 */
@Injectable()
export class GdacsProvider implements DisasterProvider {
  readonly source = DisasterSource.GDACS;
  private readonly logger = new Logger(GdacsProvider.name);
  private readonly feedUrl =
    'https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=EQ;TC;FL;VO;WF;TS';

  constructor(private readonly http: HttpService) {}

  async fetchEvents(): Promise<NormalizedDisasterEvent[]> {
    try {
      const { data } = await firstValueFrom(this.http.get<GdacsFeed>(this.feedUrl, { timeout: 10_000 }));
      const events: NormalizedDisasterEvent[] = [];

      for (const feature of data.features ?? []) {
        const type = EVENT_TYPE_MAP[feature.properties.eventtype];
        if (!type) continue;

        const [lng, lat] = feature.geometry.coordinates;
        events.push({
          source: this.source,
          externalId: String(feature.properties.eventid),
          type,
          title: feature.properties.name,
          description: feature.properties.severitydata?.severitytext ?? feature.properties.name,
          riskLevel: this.riskLevel(feature.properties.alertlevel),
          lat,
          lng,
          radiusKm: this.radiusFor(type, feature.properties.alertlevel),
          country: feature.properties.iso3 ?? feature.properties.country,
          sourceUrl: feature.properties.url?.report ?? null,
          eventTime: new Date(feature.properties.fromdate),
          expiresAt: feature.properties.todate ? new Date(feature.properties.todate) : null,
          isActive: true,
          metadata: { gdacsAlertLevel: feature.properties.alertlevel },
        });
      }
      return events;
    } catch (err) {
      this.logger.warn(`GDACS fetch failed: ${(err as Error).message}`);
      return [];
    }
  }

  private riskLevel(alert: GdacsFeature['properties']['alertlevel']): RiskLevel {
    switch (alert) {
      case 'Red':
        return RiskLevel.RED;
      case 'Orange':
        return RiskLevel.ORANGE;
      default:
        return RiskLevel.GREEN;
    }
  }

  private radiusFor(type: DisasterType, alert: GdacsFeature['properties']['alertlevel']): number {
    const base = type === DisasterType.CYCLONE ? 250 : type === DisasterType.FLOOD ? 100 : 150;
    return alert === 'Red' ? base * 1.5 : base;
  }
}
