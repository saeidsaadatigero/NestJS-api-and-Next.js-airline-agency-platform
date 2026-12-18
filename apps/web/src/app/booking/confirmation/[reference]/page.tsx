
// apps/web/src/app/booking/confirmation/[reference]/page.tsx

import { cookies } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { initiateZarinpalPayment } from './actions';

const API_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4000/api/v1';

interface Passenger {
  id: string;
  type: 'ADULT' | 'CHILD' | 'INFANT';
  gender: 'MALE' | 'FEMALE';
  firstNameEn: string;
  lastNameEn: string;
  nationalId: string | null;
  passportNo: string | null;
  birthDate: string;
}

interface Booking {
  id: string;
  reference: string;
  status: 'PENDING_PAYMENT' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED';
  totalToman: number;
  expiresAt: string;
  createdAt: string;
  passengers: Passenger[];
  flight: {
    flightNumber: string;
    departureAt: string;
    arrivalAt: string;
    cabin: string;
    airline: {
      nameFa: string;
      code: string;
    };
    origin: {
      iata: string;
      nameFa: string;
      cityFa: string;
    };
    destination: {
      iata: string;
      nameFa: string;
      cityFa: string;
    };
  };
}

interface ApiResponse<T> {
  status: 'success' | 'error';
  data: T | null;
  message: string;
  errors: string[] | null;
}

function formatPrice(value: number): string {
  return new Intl.NumberFormat('fa-IR').format(value) + ' تومان';
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('fa-IR', {
    dateStyle: 'full',
    timeZone: 'Asia/Tehran',
  }).format(new Date(value));
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat('fa-IR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Tehran',
  }).format(new Date(value));
}

function getBookingStatus(status: Booking['status']) {
  switch (status) {
    case 'PENDING_PAYMENT':
      return {
        label: 'در انتظار پرداخت',
        className: 'bg-amber-100 text-amber-800',
      };
    case 'CONFIRMED':
      return {
        label: 'رزرو تأیید شده',
        className: 'bg-green-100 text-green-800',
      };
    case 'CANCELLED':
      return {
        label: 'لغو شده',
        className: 'bg-red-100 text-red-800',
      };
    case 'EXPIRED':
      return {
        label: 'منقضی شده',
        className: 'bg-gray-100 text-gray-700',
      };
  }
}

function getPassengerType(type: Passenger['type']): string {
  const labels = {
    ADULT: 'بزرگسال',
    CHILD: 'کودک',
    INFANT: 'نوزاد',
  };

  return labels[type];
}

export default async function BookingConfirmationPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const jar = await cookies();
  const accessToken = jar.get('access_token')?.value;

  if (!accessToken) {
    redirect('/login');
  }

  let bookings: Booking[] = [];

  try {
    const response = await fetch(`${API_URL}/bookings/me`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (response.status === 401) {
      redirect('/login');
    }

    if (!response.ok) {
      throw new Error('Failed to retrieve bookings');
    }

    const body = (await response.json()) as ApiResponse<Booking[]>;

    if (body.status !== 'success' || !Array.isArray(body.data)) {
      throw new Error(body.message || 'Invalid booking response');
    }

    bookings = body.data;
  } catch (error) {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') {
      throw error;
    }

    return (
      <main className="mx-auto max-w-3xl px-5 py-16">
        <section className="rounded-2xl bg-white p-8 text-center shadow">
          <h1 className="text-2xl font-bold text-pine-900">
            دریافت اطلاعات رزرو ناموفق بود
          </h1>
          <p className="mt-4 text-gray-600">
            ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-full bg-berry px-6 py-3 font-bold text-white"
          >
            بازگشت به صفحه اصلی
          </Link>
        </section>
      </main>
    );
  }

  const booking = bookings.find(
    (item) => item.reference.toUpperCase() === reference.toUpperCase(),
  );

  if (!booking) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16">
        <section className="rounded-2xl bg-white p-8 text-center shadow">
          <h1 className="text-2xl font-bold text-pine-900">
            رزرو پیدا نشد
          </h1>
          <p className="mt-4 text-gray-600">
            رزروی با این کد پیگیری در حساب شما وجود ندارد.
          </p>
          <p className="mt-3 font-mono text-sm" dir="ltr">
            {reference}
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-full bg-berry px-6 py-3 font-bold text-white"
          >
            بازگشت به صفحه اصلی
          </Link>
        </section>
      </main>
    );
  }

  const status = getBookingStatus(booking.status);

  return (
    <main className="mx-auto max-w-4xl px-5 py-12">
      <section className="overflow-hidden rounded-3xl bg-white shadow-lg">
        <div className="border-b border-frost bg-pine-900 px-6 py-8 text-center text-white">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/15 text-3xl">
            ✓
          </div>

          <h1 className="mt-4 text-2xl font-bold">
            درخواست رزرو شما ثبت شد
          </h1>

          <p className="mt-2 text-sm text-white/80">
            اطلاعات رزرو و کد پیگیری شما در ادامه قرار دارد.
          </p>
        </div>

        <div className="grid gap-6 p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-gray-500">کد پیگیری رزرو</p>
              <p
                className="mt-1 text-2xl font-bold tracking-wider text-pine-900"
                dir="ltr"
              >
                {booking.reference}
              </p>
            </div>

            <span
              className={`rounded-full px-4 py-2 text-sm font-bold ${status.className}`}
            >
              {status.label}
            </span>
          </div>

          <div className="rounded-2xl border border-frost p-5">
            <h2 className="mb-5 text-lg font-bold text-pine-900">
              اطلاعات پرواز
            </h2>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-gray-500">مبدأ</p>
                <p className="mt-1 text-lg font-bold">
                  {booking.flight.origin.cityFa}
                </p>
                <p className="text-sm text-gray-600">
                  {booking.flight.origin.nameFa}
                </p>
                <p className="mt-1 font-mono text-sm" dir="ltr">
                  {booking.flight.origin.iata}
                </p>
                <p className="mt-2 text-xl font-bold">
                  {formatTime(booking.flight.departureAt)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">مقصد</p>
                <p className="mt-1 text-lg font-bold">
                  {booking.flight.destination.cityFa}
                </p>
                <p className="text-sm text-gray-600">
                  {booking.flight.destination.nameFa}
                </p>
                <p className="mt-1 font-mono text-sm" dir="ltr">
                  {booking.flight.destination.iata}
                </p>
                <p className="mt-2 text-xl font-bold">
                  {formatTime(booking.flight.arrivalAt)}
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-3 border-t border-frost pt-4 text-sm sm:grid-cols-2">
              <p>
                <span className="text-gray-500">شرکت هواپیمایی: </span>
                <strong>{booking.flight.airline.nameFa}</strong>
              </p>
              <p>
                <span className="text-gray-500">شماره پرواز: </span>
                <strong dir="ltr">{booking.flight.flightNumber}</strong>
              </p>
              <p>
                <span className="text-gray-500">تاریخ پرواز: </span>
                <strong>{formatDate(booking.flight.departureAt)}</strong>
              </p>
              <p>
                <span className="text-gray-500">کلاس پروازی: </span>
                <strong>{booking.flight.cabin}</strong>
              </p>
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-lg font-bold text-pine-900">
              اطلاعات مسافران
            </h2>

            <div className="grid gap-3">
              {booking.passengers.map((passenger, index) => (
                <div
                  key={passenger.id}
                  className="rounded-xl border border-frost p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold" dir="ltr">
                      {passenger.firstNameEn} {passenger.lastNameEn}
                    </p>
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs">
                      {getPassengerType(passenger.type)}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-gray-500">
                    مسافر شماره {index + 1}
                  </p>

                  {passenger.passportNo && (
                    <p className="mt-1 text-sm text-gray-600" dir="ltr">
                      Passport: {passenger.passportNo}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-gray-50 p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-gray-600">
                مبلغ کل رزرو
              </span>
              <strong className="text-xl text-pine-900">
                {formatPrice(booking.totalToman)}
              </strong>
            </div>

                {booking.status === 'PENDING_PAYMENT' && (
                <>
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900">
                    این رزرو هنوز پرداخت نشده است. مهلت نگهداری صندلی تا{' '}
                    {formatTime(booking.expiresAt)} است. برای قطعی شدن رزرو باید
                    فرایند پرداخت انجام شود.
                    </div>

                    <form
                    action={initiateZarinpalPayment}
                    className="mt-5"
                    >
                    <input
                        type="hidden"
                        name="bookingId"
                        value={booking.id}
                    />

                    <button
                        type="submit"
                        className="w-full rounded-full bg-berry px-6 py-3 font-bold text-white transition hover:bg-berry-dark"
                    >
                        پرداخت آنلاین با زرین‌پال
                    </button>
                    </form>
                </>
                )}
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/"
              className="rounded-full bg-berry px-6 py-3 text-center font-bold text-white hover:bg-berry-dark"
            >
              بازگشت به صفحه اصلی
            </Link>

            {/* <button
              type="button"
              onClick={() => window.print()}
              className="rounded-full border border-frost px-6 py-3 font-bold text-pine-900 hover:bg-gray-50"
            >
              چاپ تأییدیه
            </button> */}
          </div>
        </div>
      </section>
    </main>
  );
}
