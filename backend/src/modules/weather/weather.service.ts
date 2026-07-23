import { HttpService } from '@nestjs/axios';
import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

export interface CurrentWeather {
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  windKph: number;
  condition: string;
  icon: string;
  observedAt: string;
}

interface OpenWeatherResponse {
  main: { temp: number; feels_like: number; humidity: number };
  wind: { speed: number };
  weather: { main: string; description: string; icon: string }[];
  dt: number;
}

/** Thin proxy over OpenWeather's current-conditions endpoint for the dashboard weather widget. */
@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  async current(lat: number, lng: number): Promise<CurrentWeather> {
    const apiKey = this.config.get<string>('providers.openWeatherApiKey');
    if (!apiKey) {
      throw new BadGatewayException('Weather provider not configured (OPENWEATHER_API_KEY missing)');
    }

    try {
      const { data } = await firstValueFrom(
        this.http.get<OpenWeatherResponse>('https://api.openweathermap.org/data/2.5/weather', {
          params: { lat, lon: lng, units: 'metric', appid: apiKey },
          timeout: 8_000,
        }),
      );

      return {
        tempC: data.main.temp,
        feelsLikeC: data.main.feels_like,
        humidity: data.main.humidity,
        windKph: data.wind.speed * 3.6,
        condition: data.weather[0]?.description ?? 'unknown',
        icon: data.weather[0]?.icon ?? '',
        observedAt: new Date(data.dt * 1000).toISOString(),
      };
    } catch (err) {
      this.logger.warn(`OpenWeather fetch failed: ${(err as Error).message}`);
      throw new BadGatewayException('Unable to fetch current weather');
    }
  }
}
