import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';
import { ensureFirebaseApp } from '../../common/firebase/firebase-admin.util';

export interface PushPayload {
  token: string;
  title: string;
  body: string;
  critical: boolean;
  data?: Record<string, string>;
}

/**
 * Thin wrapper around firebase-admin Cloud Messaging. When Firebase credentials aren't
 * configured (e.g. local dev), sends are logged instead of thrown, so the rest of the
 * alert pipeline can still be exercised without a real Firebase project.
 */
@Injectable()
export class FcmService implements OnModuleInit {
  private readonly logger = new Logger(FcmService.name);
  private enabled = false;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    const app = ensureFirebaseApp(this.config);
    if (!app) {
      this.logger.warn('Firebase credentials not configured - push notifications will be logged, not sent');
      return;
    }
    this.enabled = true;
  }

  /** Throws on failure so the caller (NotificationsService) can record/retry it. */
  async send(payload: PushPayload): Promise<void> {
    if (!this.enabled) {
      this.logger.log(`[DEV] Would send push to ${payload.token.slice(0, 12)}...: ${payload.title}`);
      return;
    }

    const message: admin.messaging.Message = {
      token: payload.token,
      notification: { title: payload.title, body: payload.body },
      data: payload.data ?? {},
      android: {
        priority: 'high',
        notification: {
          channelId: payload.critical ? 'sentinelearth_critical' : 'sentinelearth_default',
          sound: payload.critical ? 'critical_alarm' : 'default',
          visibility: 'public',
        },
      },
      apns: {
        headers: { 'apns-priority': '10' },
        payload: {
          aps: {
            sound: payload.critical ? { critical: true, name: 'critical_alarm.caf', volume: 1.0 } : 'default',
            'interruption-level': payload.critical ? 'critical' : 'time-sensitive',
            contentAvailable: true,
          },
        },
      },
    };

    await admin.messaging().send(message);
  }
}
