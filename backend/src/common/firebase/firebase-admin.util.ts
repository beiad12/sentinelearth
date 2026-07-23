import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';

/**
 * Lazily initializes the (singleton) firebase-admin app on first use, shared by
 * FcmService (push delivery) and AuthService (verifying Google/Apple ID tokens) so
 * neither depends on the other's module init order.
 */
export function ensureFirebaseApp(config: ConfigService): admin.app.App | null {
  const projectId = config.get<string>('firebase.projectId');
  const clientEmail = config.get<string>('firebase.clientEmail');
  const privateKey = config.get<string>('firebase.privateKey');

  if (!projectId || !clientEmail || !privateKey) {
    return null;
  }

  if (admin.apps.length) {
    return admin.apps[0] as admin.app.App;
  }

  return admin.initializeApp({ credential: admin.credential.cert({ projectId, clientEmail, privateKey }) });
}
