// apps/web/src/app/booking/confirmation/[reference]/actions.ts
'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const API_URL =
  process.env.API_INTERNAL_URL ??
  'http://localhost:4000/api/v1';

export async function initiateZarinpalPayment(
  formData: FormData,
): Promise<void> {
  const bookingId = String(
    formData.get('bookingId') ?? '',
  );

  if (!bookingId) {
    redirect('/booking/payment-result?status=failed');
  }

  const cookieStore = await cookies();
  const accessToken =
    cookieStore.get('access_token')?.value;

  if (!accessToken) {
    redirect('/login');
  }

  const response = await fetch(
    API_URL +
      '/payments/zarinpal/' +
      encodeURIComponent(bookingId),
    {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + accessToken,
        Accept: 'application/json',
      },
      cache: 'no-store',
    },
  );

  const body = (await response
    .json()
    .catch(() => null)) as {
    status?: string;
    data?: {
      paymentUrl?: string;
    };
  } | null;

  if (
    !response.ok ||
    body?.status !== 'success' ||
    !body.data?.paymentUrl
  ) {
    redirect('/booking/payment-result?status=failed');
  }

  redirect(body.data.paymentUrl);
}