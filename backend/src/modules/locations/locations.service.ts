import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FavoriteLocation } from './entities/favorite-location.entity';
import { CreateFavoriteLocationDto } from './dto/create-favorite-location.dto';

@Injectable()
export class LocationsService {
  constructor(@InjectRepository(FavoriteLocation) private readonly repo: Repository<FavoriteLocation>) {}

  findAllForUser(userId: string): Promise<FavoriteLocation[]> {
    return this.repo.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  create(userId: string, dto: CreateFavoriteLocationDto): Promise<FavoriteLocation> {
    return this.repo.save(this.repo.create({ ...dto, userId }));
  }

  async remove(userId: string, id: string): Promise<void> {
    const location = await this.repo.findOne({ where: { id } });
    if (!location) {
      throw new NotFoundException('Favorite location not found');
    }
    if (location.userId !== userId) {
      throw new ForbiddenException();
    }
    await this.repo.remove(location);
  }
}
