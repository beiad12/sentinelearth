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

  @Column({ type: 'enum', enum: AuthProvider, default: AuthProvider.ANONYMOUS })
  authProvider: AuthProvider;

  @Index({ unique: true, where: '"providerSubject" IS NOT NULL' })
  @Column({ type: 'varchar', nullable: true })
  providerSubject: string | null;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.USER })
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

  @Column({ type: 'double precision', nullable: true })
  lastLat: number | null;

  @Column({ type: 'double precision', nullable: true })
  lastLng: number | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastLocationAt: Date | null;

  @Column({ type: 'simple-json', nullable: true })
  emergencyContacts: { name: string; phone: string }[] | null;

  @OneToMany(() => FavoriteLocation, (loc) => loc.user)
  favoriteLocations: FavoriteLocation[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
