import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { DisasterType } from '../../../common/enums/disaster-type.enum';
import { RiskLevel } from '../../../common/enums/risk-level.enum';
import { DisasterSource } from '../entities/disaster.entity';
import { DisasterProvider, NormalizedDisasterEvent } from './disaster-provider.interface';

interface NwsFeature {
  id: string;
  properties: {
    event: string;
    headline: string | null;
    description: string | null;
    severity: 'Extreme' | 'Severe' | 'Moderate' | 'Minor' | 'Unknown';
    urgency: string;
    areaDesc: string;
    effective: string;
    expires: string;
    '@id': string;
  };
  geometry: { type: 'Polygon' | 'MultiPolygon' | 'Point'; coordinates: unknown } | null;
}

interface NwsFeed {
  features: NwsFeature[];
}

const EVENT_TYPE_KEYWORDS: Array<[RegExp, DisasterType]> = [
  [/tornado/i, DisasterType.TORNADO],
  [/hurricane|tropical storm|typhoon/i, DisasterType.HURRICANE],
  [/tropical cyclone|cyclone/i, DisasterType.CYCLONE],
  [/tsunami/i, DisasterType.TSUNAMI],
  [/flash flood|flood/i, DisasterType.FLOOD],
  [/fire|red flag/i, DisasterType.WILDFIRE],
  [/volcan/i, DisasterType.VOLCANO],
  [/excessive heat|heat advisory/i, DisasterType.HEAT_WAVE],
  [/wind chill|extreme cold|winter storm|blizzard|freeze/i, DisasterType.COLD_WAVE],
  [/severe thunderstorm|thunderstorm/i, DisasterType.SEVERE_THUNDERSTORM],
  [/landslide|mud slide|debris flow/i, DisasterType.LANDSLIDE],
];

/** NOAA / National Weather Service active CAP alerts feed (api.weather.gov) - US coverage, no API key required. */
@Injectable()
export class NwsProvider implements DisasterProvider {
  readonly source = DisasterSource.NWS;
  private readonly logger = new Logger(NwsProvider.name);
  private readonly feedUrl =
    'https://api.weather.gov/alerts/active?severity=Extreme,Severe,Moderate&status=actual';

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  async fetchEvents(): Promise<NormalizedDisasterEvent[]> {
    try {
      const { data } = await firstValueFrom(
        this.http.get<NwsFeed>(this.feedUrl, {
          timeout: 10_000,
          headers: {
            Accept: 'application/geo+json',
            'User-Agent': this.config.get<string>('providers.nwsUserAgent'),
          },
        }),
      );

      const events: NormalizedDisasterEvent[] = [];
      for (const feature of data.features ?? []) {
        const type = this.mapEventType(feature.properties.event);
        if (!type) continue; // out of scope for this app (e.g. "Air Quality Alert")

        const centroid = this.centroidOf(feature.geometry);
        if (!centroid) continue; // zone-only alert with no resolvable point geometry

        events.push({
          source: this.source,
          externalId: feature.id,
          type,
          title: feature.properties.headline ?? feature.properties.event,
          description: feature.properties.description,
          riskLevel: this.riskLevel(feature.properties.severity),
          lat: centroid.lat,
          lng: centroid.lng,
          radiusKm: 60,
          country: 'US',
          region: feature.properties.areaDesc,
          sourceUrl: feature.properties['@id'],
          eventTime: new Date(feature.properties.effective),
          expiresAt: feature.properties.expires ? new Date(feature.properties.expires) : null,
          isActive: true,
          metadata: { urgency: feature.properties.urgency, rawEvent: feature.properties.event },
        });
      }
      return events;
    } catch (err) {
      this.logger.warn(`NWS fetch failed: ${(err as Error).message}`);
      return [];
    }
  }

  private mapEventType(event: string): DisasterType | null {
    const match = EVENT_TYPE_KEYWORDS.find(([regex]) => regex.test(event));
    return match ? match[1] : null;
  }

  private riskLevel(severity: string): RiskLevel {
    switch (severity) {
      case 'Extreme':
        return RiskLevel.RED;
      case 'Severe':
        return RiskLevel.ORANGE;
      case 'Moderate':
        return RiskLevel.YELLOW;
      default:
        return RiskLevel.GREEN;
    }
  }

  /** Averages polygon vertices to a rough centroid; good enough for a proximity radius check, not surveying precision. */
  private centroidOf(geometry: NwsFeature['geometry']): { lat: number; lng: number } | null {
    if (!geometry) return null;
    if (geometry.type === 'Point') {
      const [lng, lat] = geometry.coordinates as [number, number];
      return { lat, lng };
    }

    const rings: [number, number][][] =
      geometry.type === 'Polygon'
        ? (geometry.coordinates as [number, number][][])
        : (geometry.coordinates as [number, number][][][])[0];

    const points = rings[0] ?? [];
    if (points.length === 0) return null;

    const sum = points.reduce((acc, [lng, lat]) => ({ lat: acc.lat + lat, lng: acc.lng + lng }), {
      lat: 0,
      lng: 0,
    });
    return { lat: sum.lat / points.length, lng: sum.lng / points.length };
  }
}
