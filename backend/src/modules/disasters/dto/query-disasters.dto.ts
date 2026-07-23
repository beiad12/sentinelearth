import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsLatitude, IsLongitude, IsOptional, IsPositive } from 'class-validator';
import { DisasterType } from '../../../common/enums/disaster-type.enum';
import { RiskLevel } from '../../../common/enums/risk-level.enum';

export class QueryDisastersDto {
  @ApiPropertyOptional({ enum: DisasterType })
  @IsOptional()
  @IsEnum(DisasterType)
  type?: DisasterType;

  @ApiPropertyOptional({ enum: RiskLevel })
  @IsOptional()
  @IsEnum(RiskLevel)
  minRiskLevel?: RiskLevel;

  @ApiPropertyOptional({ description: 'Latitude of the centre point for a proximity search' })
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  lat?: number;

  @ApiPropertyOptional({ description: 'Longitude of the centre point for a proximity search' })
  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  lng?: number;

  @ApiPropertyOptional({ description: 'Search radius in km, used together with lat/lng', default: 500 })
  @IsOptional()
  @Type(() => Number)
  @IsPositive()
  radiusKm?: number;
}
