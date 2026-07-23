import { DisasterType } from '../../../common/enums/disaster-type.enum';
import { RiskLevel } from '../../../common/enums/risk-level.enum';
import { DisasterSource } from '../entities/disaster.entity';

/** A single hazard event as normalized by a provider, before persistence. */
export interface NormalizedDisasterEvent {
  source: DisasterSource;
  externalId: string;
  type: DisasterType;
  title: string;
  description?: string | null;
  riskLevel: RiskLevel;
  magnitude?: number | null;
  lat: number;
  lng: number;
  radiusKm: number;
  country?: string | null;
  region?: string | null;
  sourceUrl?: string | null;
  eventTime: Date;
  expiresAt?: Date | null;
  isActive: boolean;
  metadata?: Record<string, unknown>;
}

/** Every live data source implements this so the ingestion scheduler can treat them uniformly. */
export interface DisasterProvider {
  readonly source: DisasterSource;
  fetchEvents(): Promise<NormalizedDisasterEvent[]>;
}
