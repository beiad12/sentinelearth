import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { DisasterType } from '../../../common/enums/disaster-type.enum';
import { RiskLevel } from '../../../common/enums/risk-level.enum';
import { DisasterSource } from '../entities/disaster.entity';
import { DisasterProvider, NormalizedDisasterEvent } from './disaster-provider.interface';

interface FireHotspot {
  lat: number;
  lng: number;
  frp: number; // fire radiative power (MW) - rough intensity proxy
  confidence: string;
  acqDate: string;
}

/**
 * NASA FIRMS (Fire Information for Resource Management System) near-real-time VIIRS
 * hotspot detections. Requires a free MAP_KEY (https://firms.modaps.eosdis.nasa.gov/api/).
 * Raw output is per-pixel (often thousands of points); we grid-cluster nearby high-confidence
 * hotspots into wildfire "events" so they're meaningful on a world map instead of noise.
 */
@Injectable()
export class FirmsProvider implements DisasterProvider {
  readonly source = DisasterSource.NASA_FIRMS;
  private readonly logger = new Logger(FirmsProvider.name);
  private readonly GRID_DEGREES = 0.5;
  private readonly MIN_CLUSTER_SIZE = 4;

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  async fetchEvents(): Promise<NormalizedDisasterEvent[]> {
    const mapKey = this.config.get<string>('providers.nasaFirmsMapKey');
    if (!mapKey) {
      this.logger.debug('NASA_FIRMS_MAP_KEY not configured - skipping wildfire ingestion');
      return [];
    }

    try {
      const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${mapKey}/VIIRS_SNPP_NRT/world/1`;
      const { data } = await firstValueFrom(
        this.http.get<string>(url, { timeout: 20_000, responseType: 'text' }),
      );
      const hotspots = this.parseCsv(data);
      const clusters = this.cluster(hotspots);

      return clusters.map(
        (cluster) =>
          ({
            source: this.source,
            externalId: `firms-${this.GRID_DEGREES}-${cluster.gridKey}-${cluster.acqDate}`,
            type: DisasterType.WILDFIRE,
            title: `Active wildfire cluster (${cluster.count} detections) near ${cluster.lat.toFixed(2)}, ${cluster.lng.toFixed(2)}`,
            description: `${cluster.count} VIIRS satellite fire detections clustered in this area in the last 24h. Total fire radiative power ~${Math.round(cluster.totalFrp)} MW.`,
            riskLevel: this.riskLevel(cluster.count, cluster.totalFrp),
            lat: cluster.lat,
            lng: cluster.lng,
            radiusKm: Math.min(15 + cluster.count * 1.5, 80),
            sourceUrl: 'https://firms.modaps.eosdis.nasa.gov/map/',
            eventTime: new Date(cluster.acqDate),
            isActive: true,
            metadata: { detectionCount: cluster.count, totalFrpMw: cluster.totalFrp },
          }) satisfies NormalizedDisasterEvent,
      );
    } catch (err) {
      this.logger.warn(`NASA FIRMS fetch failed: ${(err as Error).message}`);
      return [];
    }
  }

  private parseCsv(csv: string): FireHotspot[] {
    const lines = csv.trim().split('\n');
    if (lines.length < 2) return [];
    const header = lines[0].split(',');
    const idx = (name: string) => header.indexOf(name);
    const latIdx = idx('latitude');
    const lngIdx = idx('longitude');
    const frpIdx = idx('frp');
    const confIdx = idx('confidence');
    const dateIdx = idx('acq_date');

    const hotspots: FireHotspot[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',');
      if (cols.length < header.length) continue;
      const confidence = cols[confIdx];
      // Skip low-confidence detections (VIIRS uses 'l'/'n'/'h'; MODIS uses numeric %).
      if (confidence === 'l' || confidence === 'low') continue;

      hotspots.push({
        lat: parseFloat(cols[latIdx]),
        lng: parseFloat(cols[lngIdx]),
        frp: parseFloat(cols[frpIdx]) || 0,
        confidence,
        acqDate: cols[dateIdx],
      });
    }
    return hotspots;
  }

  private cluster(hotspots: FireHotspot[]) {
    const grid = new Map<
      string,
      { lat: number; lng: number; count: number; totalFrp: number; acqDate: string; gridKey: string }
    >();

    for (const hotspot of hotspots) {
      const gx = Math.round(hotspot.lat / this.GRID_DEGREES);
      const gy = Math.round(hotspot.lng / this.GRID_DEGREES);
      const key = `${gx}:${gy}`;
      const existing = grid.get(key);
      if (existing) {
        existing.count += 1;
        existing.totalFrp += hotspot.frp;
        existing.lat = (existing.lat * (existing.count - 1) + hotspot.lat) / existing.count;
        existing.lng = (existing.lng * (existing.count - 1) + hotspot.lng) / existing.count;
      } else {
        grid.set(key, {
          lat: hotspot.lat,
          lng: hotspot.lng,
          count: 1,
          totalFrp: hotspot.frp,
          acqDate: hotspot.acqDate,
          gridKey: key,
        });
      }
    }

    return Array.from(grid.values()).filter((c) => c.count >= this.MIN_CLUSTER_SIZE);
  }

  private riskLevel(count: number, totalFrp: number): RiskLevel {
    if (count >= 40 || totalFrp >= 2000) return RiskLevel.RED;
    if (count >= 15 || totalFrp >= 800) return RiskLevel.ORANGE;
    if (count >= 4) return RiskLevel.YELLOW;
    return RiskLevel.GREEN;
  }
}
