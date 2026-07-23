import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('favorite_locations')
export class FavoriteLocation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.favoriteLocations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @Column()
  label: string;

  @Column({ type: 'real' })
  lat: number;

  @Column({ type: 'real' })
  lng: number;

  @Column({ type: 'int', nullable: true })
  radiusKm: number | null;

  @CreateDateColumn()
  createdAt: Date;
}
