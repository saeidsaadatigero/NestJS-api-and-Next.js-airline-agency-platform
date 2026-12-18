// apps/api/src/agencies/agencies.service.ts
import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { AgenciesRepository } from './agencies.repository';
import { CreateAgencyDto } from './dto/agencies.dto';

@Injectable()
export class AgenciesService {
  constructor(private readonly agencies: AgenciesRepository) {}

  list() {
    return this.agencies.list();
  }

  async create(dto: CreateAgencyDto) {
    const adminPasswordHash = await bcrypt.hash(dto.adminPassword, 10);
    try {
      return await this.agencies.createWithAdmin({
        name: dto.name,
        slug: dto.slug,
        licenseNo: dto.licenseNo,
        commissionPercent: dto.commissionPercent,
        adminEmail: dto.adminEmail.toLowerCase(),
        adminPasswordHash,
        adminFirstName: dto.adminFirstName,
        adminLastName: dto.adminLastName,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Agency slug or admin email already exists');
      }
      throw error;
    }
  }
}
