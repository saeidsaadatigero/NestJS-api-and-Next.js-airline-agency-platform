// apps/api/src/bookings/dto/bookings.dto.ts
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsUUID,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Gender, PassengerType } from '@prisma/client';

export class PassengerDto {
  @IsEnum(PassengerType)
  type: PassengerType;

  @IsEnum(Gender)
  gender: Gender;

  @Matches(/^[A-Za-z ]{2,40}$/, { message: 'firstNameEn must contain English letters only' })
  firstNameEn: string;

  @Matches(/^[A-Za-z ]{2,40}$/, { message: 'lastNameEn must contain English letters only' })
  lastNameEn: string;

  @IsOptional()
  @Matches(/^[0-9]{10}$/, { message: 'nationalId must be 10 digits' })
  nationalId?: string;

  @IsOptional()
  @Matches(/^[A-Za-z0-9]{6,12}$/, { message: 'passportNo must be 6-12 letters or digits' })
  passportNo?: string;

  @IsDateString()
  birthDate: string;
}

export class CreateBookingDto {
  @IsUUID()
  flightId: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(9)
  @ValidateNested({ each: true })
  @Type(() => PassengerDto)
  passengers: PassengerDto[];
}
