// apps/api/src/bookings/bookings.repository.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PassengerDto } from './dto/bookings.dto';
import { SeatsUnavailableError } from './exceptions';

export interface CreateBookingInput {
  reference: string;
  userId: string;
  flightId: string;
  seats: number;
  totalToman: number;
  expiresAt: Date;
  passengers: PassengerDto[];
}

@Injectable()
export class BookingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Seat hold and booking creation happen in one transaction, so two buyers can never take the same seat.
  createWithSeatHold(input: CreateBookingInput) {
    return this.prisma.$transaction(async (tx) => {
      const held = await tx.flight.updateMany({
        where: { id: input.flightId, status: 'SCHEDULED', availableSeats: { gte: input.seats } },
        data: { availableSeats: { decrement: input.seats } },
      });
      if (held.count === 0) {
        throw new SeatsUnavailableError();
      }
      return tx.booking.create({
        data: {
          reference: input.reference,
          userId: input.userId,
          flightId: input.flightId,
          totalToman: input.totalToman,
          expiresAt: input.expiresAt,
          status: 'PENDING_PAYMENT',
          passengers: {
            create: input.passengers.map((p) => ({
              type: p.type,
              gender: p.gender,
              firstNameEn: p.firstNameEn,
              lastNameEn: p.lastNameEn,
              nationalId: p.nationalId,
              passportNo: p.passportNo,
              birthDate: new Date(p.birthDate),
            })),
          },
        },
        include: { passengers: true },
      });
    });
  }

  listByUser(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: {
        passengers: true,
        flight: { include: { airline: true, origin: true, destination: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
