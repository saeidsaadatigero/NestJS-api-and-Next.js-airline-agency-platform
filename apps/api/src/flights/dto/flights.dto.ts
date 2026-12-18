// apps/api/src/flights/dto/flights.dto.ts
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { CabinClass } from '@prisma/client';

export class SearchFlightsQueryDto {
  @IsOptional()
  @IsString()
  @Length(3, 3)
  from?: string;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  to?: string;

  @IsOptional()
  @Matches(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/, { message: 'date must be in YYYY-MM-DD format' })
  date?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9)
  adults?: number;
}

export class CreateFlightDto {
  @IsOptional()
  @IsUUID()
  agencyId?: string;

  @IsString()
  @Length(2, 3)
  airlineCode: string;

  @IsString()
  @IsNotEmpty()
  flightNumber: string;

  @IsString()
  @Length(3, 3)
  originIata: string;

  @IsString()
  @Length(3, 3)
  destinationIata: string;

  @IsDateString()
  departureAt: string;

  @IsDateString()
  arrivalAt: string;

  @IsOptional()
  @IsEnum(CabinClass)
  cabin?: CabinClass;

  @IsInt()
  @Min(1)
  priceToman: number;

  @IsInt()
  @Min(1)
  @Max(500)
  totalSeats: number;
}
