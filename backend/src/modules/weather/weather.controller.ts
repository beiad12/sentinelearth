import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { WeatherService } from './weather.service';

@ApiTags('weather')
@Controller('weather')
export class WeatherController {
  constructor(private readonly weather: WeatherService) {}

  @Public()
  @Get('current')
  current(@Query('lat') lat: string, @Query('lng') lng: string) {
    return this.weather.current(parseFloat(lat), parseFloat(lng));
  }
}
