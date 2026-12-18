// apps/api/src/payments/payments.service.ts
import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentsRepository } from './payments.repository';

interface ZarinpalRequestResponse {
  data?: {
    code?: number;
    authority?: string;
    message?: string;
  };
  errors?: Array<{
    code?: number;
    message?: string;
  }>;
}

interface ZarinpalVerifyResponse {
  data?: {
    code?: number;
    ref_id?: number | string;
    message?: string;
  };
  errors?: Array<{
    code?: number;
    message?: string;
  }>;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly payments: PaymentsRepository,
    private readonly config: ConfigService,
  ) {}

  async createZarinpalPayment(
    bookingId: string,
    userId: string,
  ): Promise<{ paymentUrl: string }> {
    const booking = await this.payments.findBookingForPayment(
      bookingId,
      userId,
    );

    if (!booking) {
      throw new NotFoundException('Booking was not found');
    }

    if (booking.status !== 'PENDING_PAYMENT') {
      throw new BadRequestException(
        'Booking is not awaiting payment',
      );
    }

    if (booking.expiresAt <= new Date()) {
      throw new BadRequestException('Booking hold has expired');
    }

    if (
      !Number.isSafeInteger(booking.totalToman) ||
      booking.totalToman <= 0
    ) {
      throw new BadRequestException('Booking amount is invalid');
    }

    const merchantId = this.config.get<string>(
      'ZARINPAL_MERCHANT_ID',
    );

    if (!merchantId) {
      throw new ServiceUnavailableException(
        'ZarinPal merchant ID is not configured',
      );
    }

    const sandbox =
      this.config.get<string>('ZARINPAL_SANDBOX', 'true') === 'true';

    const callbackUrl = this.config.get<string>(
      'ZARINPAL_CALLBACK_URL',
    );

    if (!callbackUrl) {
      throw new ServiceUnavailableException(
        'ZarinPal callback URL is not configured',
      );
    }

    const payment = await this.payments.createPayment(
      booking.id,
      booking.totalToman,
    );

    const amountInRial = booking.totalToman * 10;

    if (!Number.isSafeInteger(amountInRial)) {
      await this.payments.markFailed(payment.id);
      throw new BadRequestException('Payment amount is too large');
    }

    const requestUrl = sandbox
      ? 'https://sandbox.zarinpal.com/pg/v4/payment/request.json'
      : 'https://payment.zarinpal.com/pg/v4/payment/request.json';

    let response: Response;

    try {
      response = await fetch(requestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: amountInRial,
          callback_url: callbackUrl,
          description: `Payment for flight booking ${booking.reference}`,
          metadata: {
            email: booking.user.email,
            mobile: booking.user.phone ?? undefined,
          },
        }),
        signal: AbortSignal.timeout(15000),
      });
    } catch (error) {
      await this.payments.markFailed(payment.id);

      this.logger.error(
        'ZarinPal request failed',
        error instanceof Error ? error.message : String(error),
      );

      throw new BadGatewayException(
        'Could not connect to ZarinPal',
      );
    }

    const result = (await response
      .json()
      .catch(() => null)) as ZarinpalRequestResponse | null;

    const authority = result?.data?.authority;

    if (!response.ok || result?.data?.code !== 100 || !authority) {
      await this.payments.markFailed(payment.id);

      this.logger.error(
        'ZarinPal request rejected: ' +
          JSON.stringify(result?.errors ?? result?.data ?? {}),
      );

      throw new BadGatewayException(
        'ZarinPal could not create the payment session',
      );
    }

    await this.payments.setAuthority(payment.id, authority);

    const startPayBase = sandbox
      ? 'https://sandbox.zarinpal.com/pg/StartPay/'
      : 'https://www.zarinpal.com/pg/StartPay/';

    return {
      paymentUrl: startPayBase + encodeURIComponent(authority),
    };
  }

  async handleCallback(
    authority: string,
    status: string,
  ): Promise<{
    result: 'success' | 'failed';
    reference?: string;
    refId?: string;
  }> {
    if (!authority) {
      throw new BadRequestException(
        'Payment authority is missing',
      );
    }

    const payment =
      await this.payments.findPaymentByAuthority(authority);

    if (!payment) {
      throw new NotFoundException(
        'Payment session was not found',
      );
    }

    if (payment.status === 'PAID') {
      return {
        result: 'success',
        reference: payment.booking.reference,
        refId: payment.refId ?? undefined,
      };
    }

    if (status.toUpperCase() !== 'OK') {
      await this.payments.markFailed(payment.id);

      return {
        result: 'failed',
        reference: payment.booking.reference,
      };
    }

    const merchantId = this.config.get<string>(
      'ZARINPAL_MERCHANT_ID',
    );

    if (!merchantId) {
      throw new ServiceUnavailableException(
        'ZarinPal merchant ID is not configured',
      );
    }

    const sandbox =
      this.config.get<string>('ZARINPAL_SANDBOX', 'true') === 'true';

    const verifyUrl = sandbox
      ? 'https://sandbox.zarinpal.com/pg/v4/payment/verify.json'
      : 'https://payment.zarinpal.com/pg/v4/payment/verify.json';

    const amountInRial = payment.amountToman * 10;

    let response: Response;

    try {
      response = await fetch(verifyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: amountInRial,
          authority,
        }),
        signal: AbortSignal.timeout(15000),
      });
    } catch (error) {
      this.logger.error(
        'ZarinPal verification request failed',
        error instanceof Error ? error.message : String(error),
      );

      throw new BadGatewayException(
        'Could not verify payment with ZarinPal',
      );
    }

    const result = (await response
      .json()
      .catch(() => null)) as ZarinpalVerifyResponse | null;

    const code = result?.data?.code;

    if (!response.ok || (code !== 100 && code !== 101)) {
      await this.payments.markFailed(payment.id);

      this.logger.error(
        'ZarinPal verification rejected: ' +
          JSON.stringify(result?.errors ?? result?.data ?? {}),
      );

      return {
        result: 'failed',
        reference: payment.booking.reference,
      };
    }

    const refId = String(
      result?.data?.ref_id ?? payment.refId ?? '',
    );

    if (!refId) {
      throw new BadGatewayException(
        'ZarinPal did not return a payment reference',
      );
    }

    await this.payments.markPaid(
      payment.id,
      payment.bookingId,
      refId,
    );

    return {
      result: 'success',
      reference: payment.booking.reference,
      refId,
    };
  }
}