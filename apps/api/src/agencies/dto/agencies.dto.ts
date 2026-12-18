// apps/api/src/agencies/dto/agencies.dto.ts
import { IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CreateAgencyDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @Matches(/^[a-z0-9-]{3,40}$/, { message: 'slug must be 3-40 lowercase letters, digits or dashes' })
  slug: string;

  @IsOptional()
  @IsString()
  licenseNo?: string;

  @IsInt()
  @Min(0)
  @Max(30)
  commissionPercent: number;

  @IsEmail()
  adminEmail: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  adminPassword: string;

  @IsString()
  @IsNotEmpty()
  adminFirstName: string;

  @IsString()
  @IsNotEmpty()
  adminLastName: string;
}
