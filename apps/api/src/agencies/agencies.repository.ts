// apps/api/src/agencies/agencies.repository.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateAgencyWithAdminInput {
  name: string;
  slug: string;
  licenseNo?: string;
  commissionPercent: number;
  adminEmail: string;
  adminPasswordHash: string;
  adminFirstName: string;
  adminLastName: string;
}

@Injectable()
export class AgenciesRepository {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.agency.findMany({
      include: { _count: { select: { flights: true, users: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  createWithAdmin(input: CreateAgencyWithAdminInput) {
    return this.prisma.$transaction(async (tx) => {
      const agency = await tx.agency.create({
        data: {
          name: input.name,
          slug: input.slug,
          licenseNo: input.licenseNo,
          commissionPercent: input.commissionPercent,
        },
      });
      await tx.user.create({
        data: {
          email: input.adminEmail,
          passwordHash: input.adminPasswordHash,
          firstName: input.adminFirstName,
          lastName: input.adminLastName,
          role: 'AGENCY_ADMIN',
          agencyId: agency.id,
        },
      });
      return agency;
    });
  }
}
