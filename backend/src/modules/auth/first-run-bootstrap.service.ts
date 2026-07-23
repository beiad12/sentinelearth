import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { Repository } from 'typeorm';
import { AuthProvider, User, UserRole } from '../users/entities/user.entity';

const DEFAULT_ADMIN_EMAIL = 'admin@sentinelearth.local';

/**
 * Desktop mode only (DB_TYPE=sqlite): if the database is brand new (zero users), creates
 * a single local admin account with a randomly generated password so the app is usable
 * immediately with no manual SQL step. Never runs against a shared Postgres deployment -
 * see docs/API.md for how to promote an admin there instead.
 */
@Injectable()
export class FirstRunBootstrapService implements OnApplicationBootstrap {
  private readonly logger = new Logger(FirstRunBootstrapService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (this.config.get<string>('database.type') !== 'sqlite') {
      return;
    }
    if ((await this.users.count()) > 0) {
      return;
    }

    const password = crypto.randomBytes(9).toString('base64url'); // 12 url-safe chars
    const admin = await this.users.save(
      this.users.create({
        email: DEFAULT_ADMIN_EMAIL,
        passwordHash: await bcrypt.hash(password, 12),
        displayName: 'Administrator',
        authProvider: AuthProvider.EMAIL,
        role: UserRole.ADMIN,
      }),
    );

    const message = [
      '',
      '============================================================',
      ' SentinelEarth - first run: an admin account was created',
      `   Email:    ${admin.email}`,
      `   Password: ${password}`,
      ' Sign in with these, then change the password from Settings.',
      '============================================================',
      '',
    ].join('\n');

    this.logger.warn(message);
    this.writeCredentialsFile(message);
  }

  private writeCredentialsFile(message: string): void {
    try {
      const sqlitePath = this.config.get<string>('database.sqlitePath')!;
      const dir = path.dirname(path.resolve(sqlitePath));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'FIRST-RUN-ADMIN-CREDENTIALS.txt'), message, 'utf8');
    } catch (err) {
      this.logger.warn(`Could not write first-run credentials file: ${(err as Error).message}`);
    }
  }
}
