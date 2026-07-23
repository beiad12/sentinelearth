import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { QueryDisastersDto } from './dto/query-disasters.dto';
import { DisastersService } from './disasters.service';

@ApiTags('disasters')
@Controller('disasters')
export class DisastersController {
  constructor(private readonly disasters: DisastersService) {}

  // Ingestion runs every minute, so a short server-side cache (keyed by full query string)
  // absorbs bursty polling from many clients without serving stale data for long.
  @Public()
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(15_000)
  @Get()
  findActive(@Query() query: QueryDisastersDto) {
    return this.disasters.findActive(query);
  }

  @Public()
  @Get('risk-level')
  riskLevel(@Query('lat') lat: string, @Query('lng') lng: string, @Query('radiusKm') radiusKm?: string) {
    return this.disasters
      .riskLevelNear(parseFloat(lat), parseFloat(lng), radiusKm ? parseFloat(radiusKm) : 200)
      .then((riskLevel) => ({ riskLevel }));
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.disasters.findOne(id);
  }
}
