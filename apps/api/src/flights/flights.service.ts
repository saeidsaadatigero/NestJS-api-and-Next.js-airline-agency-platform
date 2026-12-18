// apps/api/src/flights/flights.service.ts
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { FlightsRepository } from './flights.repository';
import { CreateFlightDto, SearchFlightsQueryDto } from './dto/flights.dto';
import { AuthUser } from '../common/auth-user';

@Injectable()
export class FlightsService {
  constructor(private readonly flights: FlightsRepository) {}

  search(query: SearchFlightsQueryDto) {
    let dayStart: Date | undefined;
    let dayEnd: Date | undefined;
    if (query.date) {
      // Day window is computed in UTC for now; Iran-timezone handling is planned for a later phase.
      dayStart = new Date(query.date + 'T00:00:00.000Z');
      dayEnd = new Date(dayStart.getTime() + 86_400_000);
    }
    return this.flights.search({
      from: query.from?.toUpperCase(),
      to: query.to?.toUpperCase(),
      dayStart,
      dayEnd,
      minSeats: query.adults ?? 1,
    });
  }

  async getById(id: string) {
    const flight = await this.flights.findById(id);
    if (!flight) {
      throw new NotFoundException('Flight not found');
    }
    return flight;
  }

  listForAgency(user: AuthUser) {
    if (!user.agencyId) {
      throw new BadRequestException('This account is not linked to an agency');
    }
    return this.flights.listByAgency(user.agencyId);
  }

  async create(user: AuthUser, dto: CreateFlightDto) {
    const agencyId = user.role === 'SUPER_ADMIN' ? dto.agencyId : user.agencyId;
    if (!agencyId) {
      throw new BadRequestException('agencyId is required');
    }
    const departureAt = new Date(dto.departureAt);
    const arrivalAt = new Date(dto.arrivalAt);
    if (arrivalAt <= departureAt) {
      throw new BadRequestException('arrivalAt must be after departureAt');
    }
    if (departureAt <= new Date()) {
      throw new BadRequestException('departureAt must be in the future');
    }
    if (dto.originIata.toUpperCase() === dto.destinationIata.toUpperCase()) {
      throw new BadRequestException('origin and destination must be different');
    }

    const [airline, origin, destination] = await Promise.all([
      this.flights.findAirlineByCode(dto.airlineCode.toUpperCase()),
      this.flights.findAirportByIata(dto.originIata.toUpperCase()),
      this.flights.findAirportByIata(dto.destinationIata.toUpperCase()),
    ]);
    if (!airline) throw new NotFoundException('Airline not found');
    if (!origin) throw new NotFoundException('Origin airport not found');
    if (!destination) throw new NotFoundException('Destination airport not found');

    return this.flights.create({
      agencyId,
      airlineId: airline.id,
      flightNumber: dto.flightNumber,
      originId: origin.id,
      destinationId: destination.id,
      departureAt,
      arrivalAt,
      cabin: dto.cabin ?? 'ECONOMY',
      priceToman: dto.priceToman,
      totalSeats: dto.totalSeats,
      availableSeats: dto.totalSeats,
    });
  }
}
