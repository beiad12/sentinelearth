import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DisasterType } from '../../common/enums/disaster-type.enum';
import { User } from './entities/user.entity';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  async findById(id: string): Promise<User> {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateProfile(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findById(id);
    Object.assign(user, dto);
    return this.repo.save(user);
  }

  async updateLocation(id: string, lat: number, lng: number): Promise<User> {
    const user = await this.findById(id);
    user.lastLat = lat;
    user.lastLng = lng;
    user.lastLocationAt = new Date();
    return this.repo.save(user);
  }

  async registerDevice(id: string, fcmToken: string): Promise<User> {
    const user = await this.findById(id);
    user.fcmToken = fcmToken;
    return this.repo.save(user);
  }

  /**
   * Users subscribed to a disaster type and with a known last location - candidates for
   * proximity alert matching. The subscribedDisasterTypes membership check happens in JS
   * (not SQL) deliberately: it's a `simple-array` column, and there's no array/string
   * function shared by both Postgres and SQLite (desktop mode) to express it portably.
   */
  async findAlertCandidates(disasterType: string): Promise<User[]> {
    const withLocation = await this.repo
      .createQueryBuilder('user')
      .where('user.notificationsEnabled = true')
      .andWhere('user.lastLat IS NOT NULL')
      .andWhere('user.lastLng IS NOT NULL')
      .getMany();

    return withLocation.filter(
      (user) =>
        user.subscribedDisasterTypes.length === 0 ||
        user.subscribedDisasterTypes.includes(disasterType as DisasterType),
    );
  }

  async count(): Promise<number> {
    return this.repo.count();
  }

  async countActiveSince(since: Date): Promise<number> {
    return this.repo.createQueryBuilder('user').where('user.lastLocationAt >= :since', { since }).getCount();
  }
}
