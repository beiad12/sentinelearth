import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CreateFavoriteLocationDto } from './dto/create-favorite-location.dto';
import { LocationsService } from './locations.service';

@ApiTags('locations')
@ApiBearerAuth()
@Controller('locations/favorites')
export class LocationsController {
  constructor(private readonly locations: LocationsService) {}

  @Get()
  findAll(@CurrentUser() user: { id: string }) {
    return this.locations.findAllForUser(user.id);
  }

  @Post()
  create(@CurrentUser() user: { id: string }, @Body() dto: CreateFavoriteLocationDto) {
    return this.locations.create(user.id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.locations.remove(user.id, id);
  }
}
