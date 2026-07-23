import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export enum NotificationStatus {
  QUEUED = 'queued',
  SENT = 'sent',
  FAILED = 'failed',
  RETRYING = 'retrying',
}

@Entity('notification_logs')
export class NotificationLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  userId: string;

  @Index()
  @Column({ type: 'varchar', nullable: true })
  disasterId: string | null;

  @Column()
  title: string;

  @Column({ type: 'text' })
  body: string;

  /** Critical alerts request platform-level override of silent mode / Do Not Disturb. */
  @Column({ type: 'boolean', default: false })
  critical: boolean;

  @Index()
  // 'varchar' rather than a native 'enum' column - better-sqlite3 (desktop mode) has no
  // enum type, and TypeScript already enforces valid values on every write path.
  @Column({ type: 'varchar', default: NotificationStatus.QUEUED })
  status: NotificationStatus;

  @Column({ type: 'int', default: 0 })
  attempts: number;

  @Column({ type: 'text', nullable: true })
  lastError: string | null;

  @Column({ type: 'datetime', nullable: true })
  sentAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
