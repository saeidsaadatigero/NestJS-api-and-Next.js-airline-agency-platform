// apps/api/src/flights/flights.repository.ts
import { Injectable } from '@nestjs/common';
import { Airline, Airport, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const FLIGHT_INCLUDE = {
  airline: true,
  origin: true,
  destination: true,
  agency: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.FlightInclude;

export interface FlightSearchParams {
  from?: string;
  to?: string;
  dayStart?: Date;
  dayEnd?: Date;
  minSeats: number;
}

@Injectable()
export class FlightsRepository {
  constructor(private readonly prisma: PrismaService) {}

  search(params: FlightSearchParams) {
    return this.prisma.flight.findMany({
      where: {
        status: 'SCHEDULED',
        availableSeats: { gte: params.minSeats },
        origin: params.from ? { iata: params.from } : undefined,
        destination: params.to ? { iata: params.to } : undefined,
        departureAt: params.dayStart
          ? { gte: params.dayStart, lt: params.dayEnd }
          : { gte: new Date() },
      },
      include: FLIGHT_INCLUDE,
      orderBy: [{ departureAt: 'asc' }, { priceToman: 'asc' }],
      take: 50,
    });
  }

  findById(id: string) {
    return this.prisma.flight.findUnique({ where: { id }, include: FLIGHT_INCLUDE });
  }

  listByAgency(agencyId: string) {
    return this.prisma.flight.findMany({
      where: { agencyId },
      include: FLIGHT_INCLUDE,
      orderBy: { departureAt: 'asc' },
      take: 200,
    });
  }

  findAirportByIata(iata: string): Promise<Airport | null> {
    return this.prisma.airport.findUnique({ where: { iata } });
  }

  findAirlineByCode(code: string): Promise<Airline | null> {
    return this.prisma.airline.findUnique({ where: { code } });
  }

  create(data: Prisma.FlightUncheckedCreateInput) {
    return this.prisma.flight.create({ data, include: FLIGHT_INCLUDE });
  }
}
