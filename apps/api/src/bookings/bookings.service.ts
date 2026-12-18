// apps/api/src/bookings/bookings.service.ts
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { BookingsRepository } from './bookings.repository';
import { FlightsRepository } from '../flights/flights.repository';
import { CreateBookingDto } from './dto/bookings.dto';
import { SeatsUnavailableError } from './exceptions';

const HOLD_MINUTES = 15;
const INFANT_PRICE_RATIO = 0.1;

@Injectable()
export class BookingsService {
  constructor(
    private readonly bookings: BookingsRepository,
    private readonly flights: FlightsRepository,
  ) {}

  async create(userId: string, dto: CreateBookingDto) {
    const flight = await this.flights.findById(dto.flightId);
    if (!flight || flight.status !== 'SCHEDULED') {
      throw new NotFoundException('Flight is not available for booking');
    }
    if (flight.departureAt <= new Date()) {
      throw new BadRequestException('This flight has already departed');
    }

    const adults = dto.passengers.filter((p) => p.type === 'ADULT').length;
    const infants = dto.passengers.filter((p) => p.type === 'INFANT').length;
    if (adults === 0) {
      throw new BadRequestException('At least one adult passenger is required');
    }
    if (infants > adults) {
      throw new BadRequestException('Each infant must travel with one adult');
    }

    // Business rule: infants do not take a seat and pay 10% of the base fare.
    const seats = dto.passengers.filter((p) => p.type !== 'INFANT').length;
    const totalToman = dto.passengers.reduce(
      (sum, p) => sum + (p.type === 'INFANT' ? Math.round(flight.priceToman * INFANT_PRICE_RATIO) : flight.priceToman),
      0,
    );

    try {
      return await this.bookings.createWithSeatHold({
        reference: 'AS' + randomBytes(4).toString('hex').toUpperCase(),
        userId,
        flightId: flight.id,
        seats,
        totalToman,
        expiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000),
        passengers: dto.passengers,
      });
    } catch (error) {
      if (error instanceof SeatsUnavailableError) {
        throw new ConflictException(error.message);
      }
      throw error;
    }
  }

  listMine(userId: string) {
    return this.bookings.listByUser(userId);
  }
}
