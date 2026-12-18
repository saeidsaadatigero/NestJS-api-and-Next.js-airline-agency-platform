// apps/api/src/payments/payments.repository.ts
import { Injectable } from '@nestjs/common';
import { PaymentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PaymentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findBookingForPayment(bookingId: string, userId: string) {
    return this.prisma.booking.findFirst({
      where: {
        id: bookingId,
        userId,
      },
      include: {
        user: {
          select: {
            email: true,
            phone: true,
          },
        },
      },
    });
  }

  createPayment(bookingId: string, amountToman: number) {
    return this.prisma.payment.create({
      data: {
        bookingId,
        gateway: 'ZARINPAL',
        amountToman,
        status: PaymentStatus.INITIATED,
      },
    });
  }

  setAuthority(paymentId: string, authority: string) {
    return this.prisma.payment.update({
      where: { id: paymentId },
      data: { authority },
    });
  }

  findPaymentByAuthority(authority: string) {
    return this.prisma.payment.findFirst({
      where: {
        authority,
        gateway: 'ZARINPAL',
      },
      include: {
        booking: true,
      },
    });
  }

  async markFailed(paymentId: string): Promise<void> {
    await this.prisma.payment.update({
      where: { id: paymentId },
      data: { status: PaymentStatus.FAILED },
    });
  }

  async markPaid(
    paymentId: string,
    bookingId: string,
    refId: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      await transaction.payment.update({
        where: { id: paymentId },
        data: {
          status: PaymentStatus.PAID,
          refId,
        },
      });

      await transaction.booking.updateMany({
        where: {
          id: bookingId,
          status: 'PENDING_PAYMENT',
        },
        data: {
          status: 'CONFIRMED',
        },
      });
    });
  }
}