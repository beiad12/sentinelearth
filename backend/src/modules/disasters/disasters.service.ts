import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { distanceKm } from '../../common/utils/geo.util';
import { RiskLevel } from '../../common/enums/risk-level.enum';
import { Disaster } from './entities/disaster.entity';
import { NormalizedDisasterEvent } from './providers/disaster-provider.interface';
import { QueryDisastersDto } from './dto/query-disasters.dto';

const RISK_ORDER: Record<RiskLevel, number> = {
  [RiskLevel.GREEN]: 0,
  [RiskLevel.YELLOW]: 1,
  [RiskLevel.ORANGE]: 2,
  [RiskLevel.RED]: 3,
};

@Injectable()
export class DisastersService {
  private readonly logger = new Logger(DisastersService.name);

  constructor(@InjectRepository(Disaster) private readonly repo: Repository<Disaster>) {}

  /** Upserts normalized events from a provider, keyed by (source, externalId). Returns newly-created events (for alert dispatch). */
  async upsertEvents(events: NormalizedDisasterEvent[]): Promise<Disaster[]> {
    if (events.length === 0) return [];

    const existingIds = new Set(
      (
        await this.repo.find({
          where: events.map((e) => ({ source: e.source, externalId: e.externalId })),
          select: ['source', 'externalId'],
        })
      ).map((d) => `${d.source}:${d.externalId}`),
    );

    // TypeORM's QueryDeepPartialEntity typing doesn't play well with the jsonb `metadata`
    // column's plain Record<string, unknown> shape; the runtime values are valid entity partials.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await this.repo.upsert(events as any[], {
      conflictPaths: ['source', 'externalId'],
      skipUpdateIfNoValuesChanged: true,
    });

    const newOnes = events.filter((e) => !existingIds.has(`${e.source}:${e.externalId}`));
    if (newOnes.length === 0) return [];

    return this.repo.find({
      where: newOnes.map((e) => ({ source: e.source, externalId: e.externalId })),
    });
  }

  /** Marks events not refreshed by a source's latest ingestion pass and past their natural expiry as inactive. */
  async deactivateExpired(): Promise<void> {
    await this.repo.update({ isActive: true, expiresAt: LessThan(new Date()) }, { isActive: false });
  }

  async findActive(query: QueryDisastersDto): Promise<Disaster[]> {
    const qb = this.repo.createQueryBuilder('d').where('d.isActive = true');

    if (query.type) {
      qb.andWhere('d.type = :type', { type: query.type });
    }
    if (query.minRiskLevel) {
      const allowed = Object.entries(RISK_ORDER)
        .filter(([, order]) => order >= RISK_ORDER[query.minRiskLevel!])
        .map(([level]) => level);
      qb.andWhere('d.riskLevel IN (:...allowed)', { allowed });
    }

    qb.orderBy('d.eventTime', 'DESC').limit(500);
    const results = await qb.getMany();

    if (query.lat !== undefined && query.lng !== undefined) {
      const radius = query.radiusKm ?? 500;
      return results.filter((d) => distanceKm(query.lat!, query.lng!, d.lat, d.lng) <= radius);
    }
    return results;
  }

  async findOne(id: string): Promise<Disaster> {
    const disaster = await this.repo.findOne({ where: { id } });
    if (!disaster) {
      throw new NotFoundException('Disaster not found');
    }
    return disaster;
  }

  /** Highest risk level among active disasters within radiusKm of a point - drives the dashboard's overall indicator. */
  async riskLevelNear(lat: number, lng: number, radiusKm: number): Promise<RiskLevel> {
    const nearby = await this.findActive({ lat, lng, radiusKm });
    if (nearby.length === 0) return RiskLevel.GREEN;
    return nearby.reduce(
      (worst, d) => (RISK_ORDER[d.riskLevel] > RISK_ORDER[worst] ? d.riskLevel : worst),
      RiskLevel.GREEN,
    );
  }

  async countActive(): Promise<number> {
    return this.repo.count({ where: { isActive: true } });
  }

  async countByType(): Promise<Record<string, number>> {
    const rows = await this.repo
      .createQueryBuilder('d')
      .select('d.type', 'type')
      .addSelect('COUNT(*)', 'count')
      .where('d.isActive = true')
      .groupBy('d.type')
      .getRawMany<{ type: string; count: string }>();
    return Object.fromEntries(rows.map((r) => [r.type, parseInt(r.count, 10)]));
  }
}
