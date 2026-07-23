import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AlertsService } from '../alerts/alerts.service';
import { DisastersService } from './disasters.service';
import { DisasterProvider } from './providers/disaster-provider.interface';
import { UsgsProvider } from './providers/usgs.provider';
import { EmscProvider } from './providers/emsc.provider';
import { NwsProvider } from './providers/nws.provider';
import { GdacsProvider } from './providers/gdacs.provider';
import { FirmsProvider } from './providers/firms.provider';

/**
 * Polls every configured provider on a fixed interval, upserts normalized events,
 * and hands newly-created events to AlertsService for proximity-based notification dispatch.
 *
 * Polling (rather than provider-side webhooks) is deliberate: none of USGS/EMSC/NWS/GDACS/FIRMS
 * offer push delivery to third parties, so a short poll interval is the standard integration
 * pattern used by other disaster-alert consumers of these feeds.
 */
@Injectable()
export class DisasterIngestionScheduler {
  private readonly logger = new Logger(DisasterIngestionScheduler.name);
  private readonly providers: DisasterProvider[];

  constructor(
    usgs: UsgsProvider,
    emsc: EmscProvider,
    nws: NwsProvider,
    gdacs: GdacsProvider,
    firms: FirmsProvider,
    private readonly disasters: DisastersService,
    private readonly alerts: AlertsService,
  ) {
    this.providers = [usgs, emsc, nws, gdacs, firms];
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async ingest(): Promise<void> {
    const results = await Promise.allSettled(this.providers.map((p) => p.fetchEvents()));

    for (const [index, result] of results.entries()) {
      const provider = this.providers[index];
      if (result.status === 'rejected') {
        this.logger.warn(`Provider ${provider.source} failed: ${result.reason}`);
        continue;
      }
      if (result.value.length === 0) continue;

      const created = await this.disasters.upsertEvents(result.value);
      this.logger.log(`${provider.source}: ${result.value.length} events processed, ${created.length} new`);

      if (created.length > 0) {
        await this.alerts.dispatchForNewDisasters(created);
      }
    }
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async expireStale(): Promise<void> {
    await this.disasters.deactivateExpired();
  }
}
