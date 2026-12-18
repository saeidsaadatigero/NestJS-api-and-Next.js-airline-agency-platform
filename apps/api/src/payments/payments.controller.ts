// apps/api/src/payments/payments.controller.ts
import {
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { AuthUser } from '../common/auth-user';
import { CurrentUser } from '../common/current-user.decorator';
import { PaymentsService } from './payments.service';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
  ) {}

  @Post('zarinpal/:bookingId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  createPayment(
    @Param('bookingId') bookingId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.payments.createZarinpalPayment(
      bookingId,
      user.id,
    );
  }

  @Get('zarinpal/callback')
  async callback(
    @Query('Authority') authority: string,
    @Query('Status') status: string,
    @Res() response: Response,
  ): Promise<void> {
    const webUrl =
      process.env.WEB_URL ?? 'http://localhost:3000';

    try {
      const result = await this.payments.handleCallback(
        authority,
        status,
      );

      const target = new URL(
        '/booking/payment-result',
        webUrl,
      );

      target.searchParams.set('status', result.result);

      if (result.reference) {
        target.searchParams.set(
          'reference',
          result.reference,
        );
      }

      if (result.refId) {
        target.searchParams.set('refId', result.refId);
      }

      response.redirect(302, target.toString());
    } catch {
      const target = new URL(
        '/booking/payment-result',
        webUrl,
      );

      target.searchParams.set('status', 'failed');

      response.redirect(302, target.toString());
    }
  }
}