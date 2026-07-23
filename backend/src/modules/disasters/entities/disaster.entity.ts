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

  // 'varchar' rather than a native 'enum' column - better-sqlite3 (desktop mode) has no
  // enum type, and TypeScript already enforces valid values on every write path.
  @Column({ type: 'varchar' })
  source: DisasterSource;

  /** The source system's own identifier for this event, for dedup/upsert. */
  @Column()
  externalId: string;

  @Column({ type: 'varchar' })
  type: DisasterType;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', default: RiskLevel.YELLOW })
  riskLevel: RiskLevel;

  // 'real'/'datetime' are the column types TypeORM accepts under both postgres and
  // better-sqlite3 (verified empirically) - explicit because bare `number`/`Date`
  // infers to 'integer'/driver-default, wrong for these, and `| null` unions erase to
  // `Object` in reflection metadata so TypeORM can't infer a type at all.
  @Column({ type: 'real', nullable: true })
  magnitude: number | null;

  @Index()
  @Column({ type: 'real' })
  lat: number;

  @Index()
  @Column({ type: 'real' })
  lng: number;

  /** Estimated radius (km) of the area at meaningful risk from this event. */
  @Column({ type: 'real', default: 25 })
  radiusKm: number;

  @Column({ type: 'varchar', nullable: true })
  country: string | null;

  @Column({ type: 'varchar', nullable: true })
  region: string | null;

  @Column({ type: 'varchar', nullable: true })
  sourceUrl: string | null;

  @Column({ type: 'datetime' })
  eventTime: Date;

  @Column({ type: 'datetime', nullable: true })
  expiresAt: Date | null;

  @Index()
  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  // 'simple-json' (portable across drivers) rather than postgres-only 'jsonb' - this
  // schema is meant to run identically under sqlite (desktop) and postgres (Docker/prod).
  @Column({ type: 'simple-json', nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
