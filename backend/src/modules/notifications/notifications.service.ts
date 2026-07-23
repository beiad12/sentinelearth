import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { Repository } from 'typeorm';
import { UsersService } from '../users/users.service';
import { NotificationLog, NotificationStatus } from './entities/notification-log.entity';
import { FcmService } from './fcm.service';

const MAX_ATTEMPTS = 5;

export interface QueueNotificationInput {
  userId: string;
  fcmToken: string | null;
  title: string;
  body: string;
  critical: boolean;
  disasterId?: string | null;
  data?: Record<string, string>;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(NotificationLog) private readonly repo: Repository<NotificationLog>,
    private readonly fcm: FcmService,
    private readonly users: UsersService,
  ) {}

  /** Persists the notification (the "offline queue") then attempts immediate delivery. */
  async queue(input: QueueNotificationInput): Promise<NotificationLog> {
    const log = await this.repo.save(
      this.repo.create({
        userId: input.userId,
        disasterId: input.disasterId ?? null,
        title: input.title,
        body: input.body,
        critical: input.critical,
        status: NotificationStatus.QUEUED,
      }),
    );

    if (!input.fcmToken) {
      // No device registered yet - stays QUEUED until a retry sweep finds a token, or user registers one.
      return log;
    }

    await this.attemptDelivery(log, input.fcmToken, input.data);
    return log;
  }

  private async attemptDelivery(
    log: NotificationLog,
    token: string,
    data?: Record<string, string>,
  ): Promise<void> {
    try {
      await this.fcm.send({ token, title: log.title, body: log.body, critical: log.critical, data });
      log.status = NotificationStatus.SENT;
      log.sentAt = new Date();
    } catch (err) {
      log.attempts += 1;
      log.lastError = (err as Error).message;
      log.status = log.attempts >= MAX_ATTEMPTS ? NotificationStatus.FAILED : NotificationStatus.RETRYING;
      this.logger.warn(`Delivery failed for ${log.id} (attempt ${log.attempts}): ${log.lastError}`);
    }
    await this.repo.save(log);
  }

  /** Battery/network-friendly retry sweep for notifications that failed or had no token at queue time. */
  @Cron('*/2 * * * *')
  async retryPending(): Promise<void> {
    const pending = await this.repo.find({
      where: [{ status: NotificationStatus.RETRYING }, { status: NotificationStatus.QUEUED }],
      take: 200,
    });
    if (pending.length === 0) return;

    this.logger.log(`Retrying ${pending.length} pending notification(s)`);
    for (const log of pending) {
      const user = await this.users.findById(log.userId).catch(() => null);
      if (!user?.fcmToken) continue;
      await this.attemptDelivery(log, user.fcmToken);
    }
  }

  async recent(limit = 100): Promise<NotificationLog[]> {
    return this.repo.find({ order: { createdAt: 'DESC' }, take: limit });
  }

  async countByStatus(): Promise<Record<string, number>> {
    const rows = await this.repo
      .createQueryBuilder('n')
      .select('n.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('n.status')
      .getRawMany<{ status: string; count: string }>();
    return Object.fromEntries(rows.map((r) => [r.status, parseInt(r.count, 10)]));
  }
}
