import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { DisasterType } from '../../../common/enums/disaster-type.enum';
import { RiskLevel } from '../../../common/enums/risk-level.enum';

export enum DisasterSource {
  USGS = 'usgs',
  EMSC = 'emsc',
  NWS = 'nws',
  GDACS = 'gdacs',
  NASA_FIRMS = 'nasa_firms',
}

/**
 * A normalized disaster/hazard event, deduplicated across sources by
 * (source, externalId). Raw provider-specific fields are kept in `metadata`.
 */
@Entity('disasters')
@Index(['source', 'externalId'], { unique: true })
@Index(['type', 'isActive'])
export class Disaster {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: DisasterSource })
  source: DisasterSource;

  /** The source system's own identifier for this event, for dedup/upsert. */
  @Column()
  externalId: string;

  @Column({ type: 'enum', enum: DisasterType })
  type: DisasterType;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'enum', enum: RiskLevel, default: RiskLevel.YELLOW })
  riskLevel: RiskLevel;

  @Column({ type: 'double precision', nullable: true })
  magnitude: number | null;

  @Index()
  @Column({ type: 'double precision' })
  lat: number;

  @Index()
  @Column({ type: 'double precision' })
  lng: number;

  /** Estimated radius (km) of the area at meaningful risk from this event. */
  @Column({ type: 'double precision', default: 25 })
  radiusKm: number;

  @Column({ type: 'varchar', nullable: true })
  country: string | null;

  @Column({ type: 'varchar', nullable: true })
  region: string | null;

  @Column({ type: 'varchar', nullable: true })
  sourceUrl: string | null;

  @Column({ type: 'timestamptz' })
  eventTime: Date;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Index()
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
