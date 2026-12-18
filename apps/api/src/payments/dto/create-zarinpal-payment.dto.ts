// apps/api/src/payments/dto/create-zarinpal-payment.dto.ts
import { IsUUID } from 'class-validator';

export class CreateZarinpalPaymentDto {
  @IsUUID()
  bookingId!: string;
}