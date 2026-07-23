import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { FavoriteLocation } from '../../locations/entities/favorite-location.entity';
import { DisasterType } from '../../../common/enums/disaster-type.enum';

export { DisasterType };

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

export enum AuthProvider {
  EMAIL = 'email',
  GOOGLE = 'google',
  APPLE = 'apple',
  ANONYMOUS = 'anonymous',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true, where: '"email" IS NOT NULL' })
  @Column({ type: 'varchar', nullable: true })
  email: string | null;

  @Column({ type: 'varchar', nullable: true, select: false })
  passwordHash: string | null;

  @Column({ type: 'varchar', nullable: true })
  displayName: string | null;

  // 'varchar' rather than a native 'enum' column - better-sqlite3 (desktop mode) has no
  // enum type, and TypeScript already enforces valid values on every write path.
  @Column({ type: 'varchar', default: AuthProvider.ANONYMOUS })
  authProvider: AuthProvider;

  @Index({ unique: true, where: '"providerSubject" IS NOT NULL' })
  @Column({ type: 'varchar', nullable: true })
  providerSubject: string | null;

  @Column({ type: 'varchar', default: UserRole.USER })
  role: UserRole;

  @Column({ type: 'varchar', nullable: true })
  fcmToken: string | null;

  @Column({ type: 'simple-array', default: '' })
  subscribedDisasterTypes: DisasterType[];

  /** Radius in kilometres within which the user wants to be alerted. */
  @Column({ type: 'int', default: 100 })
  notificationRadiusKm: number;

  @Column({ type: 'boolean', default: true })
  notificationsEnabled: boolean;

  @Column({ type: 'varchar', default: 'en' })
  language: string;

  @Column({ type: 'varchar', default: 'system' })
  themePreference: 'light' | 'dark' | 'system';

  // 'real'/'datetime' are the column types TypeORM accepts under both postgres and
  // better-sqlite3 (verified empirically) - needed explicitly because a `| null` TS
  // union type erases to `Object` in emitted reflection metadata, so TypeORM can't
  // infer a type on its own here (and would otherwise default bare `number` to
  // 'integer', silently truncating lat/lng decimals).
  @Column({ type: 'real', nullable: true })
  lastLat: number | null;

  @Column({ type: 'real', nullable: true })
  lastLng: number | null;

  @Column({ type: 'datetime', nullable: true })
  lastLocationAt: Date | null;

  @Column({ type: 'simple-json', nullable: true })
  emergencyContacts: { name: string; phone: string }[] | null;

  @OneToMany(() => FavoriteLocation, (loc) => loc.user)
  favoriteLocations: FavoriteLocation[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
