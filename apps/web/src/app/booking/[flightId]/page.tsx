
// apps/web/src/app/booking/[flightId]/page.tsx

import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const API_URL =
  process.env.API_INTERNAL_URL ?? 'http://localhost:4000/api/v1';

interface Flight {
  id: string;
  flightNumber: string;
  departureAt: string;
  arrivalAt: string;
  priceToman: number;
  availableSeats: number;
  cabin: string;
  airline: {
    nameFa: string;
    code: string;
  };
  origin: {
    iata: string;
    cityFa: string;
    nameFa: string;
  };
  destination: {
    iata: string;
    cityFa: string;
    nameFa: string;
  };
  agency: {
    name: string;
  };
}

interface PageProps {
  params: Promise<{
    flightId: string;
  }>;
  searchParams: Promise<{
    error?: string;
    reference?: string;
  }>;
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('fa-IR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Tehran',
  });
}

function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString('fa-IR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Tehran',
  });
}

function formatPrice(value: number): string {
  return value.toLocaleString('fa-IR') + ' تومان';
}

export default async function BookingPage({
  params,
  searchParams,
}: PageProps) {
  const { flightId } = await params;
  const query = await searchParams;

  const cookieStore = await cookies();
  const accessToken = cookieStore.get('access_token')?.value;

  let flight: Flight | null = null;
  let loadError = '';

  try {
    const response = await fetch(
      `${API_URL}/flights/${encodeURIComponent(flightId)}`,
      {
        cache: 'no-store',
      },
    );

    const responseBody = await response.json();

    if (!response.ok) {
      loadError =
        responseBody.message ?? 'اطلاعات پرواز دریافت نشد.';
    } else {
      flight = responseBody.data ?? responseBody;
    }
  } catch {
    loadError = 'ارتباط با سرور برقرار نشد.';
  }

  async function createBooking(formData: FormData) {
    'use server';

    const token = (await cookies()).get('access_token')?.value;

    if (!token) {
      redirect('/login');
    }

    const firstNameEn = String(formData.get('firstNameEn') ?? '').trim();
    const lastNameEn = String(formData.get('lastNameEn') ?? '').trim();
    const gender = String(formData.get('gender') ?? '');
    const birthDate = String(formData.get('birthDate') ?? '');
    const nationalId = String(formData.get('nationalId') ?? '').trim();
    const passportNo = String(formData.get('passportNo') ?? '').trim();

    if (!firstNameEn || !lastNameEn || !birthDate) {
      redirect(
        `/booking/${flightId}?error=${encodeURIComponent('اطلاعات ضروری مسافر را تکمیل کنید.')}`,
      );
    }

    if (!['MALE', 'FEMALE'].includes(gender)) {
      redirect(
        `/booking/${flightId}?error=${encodeURIComponent('جنسیت مسافر معتبر نیست.')}`,
      );
    }

    const payload = {
      flightId,
      passengers: [
        {
          type: 'ADULT',
          gender,
          firstNameEn,
          lastNameEn,
          birthDate,
          ...(nationalId ? { nationalId } : {}),
          ...(passportNo ? { passportNo } : {}),
        },
      ],
    };

    let response: Response;
    let responseBody: any;

    try {
      response = await fetch(`${API_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
        cache: 'no-store',
      });

      responseBody = await response.json();
    } catch {
      redirect(
        `/booking/${flightId}?error=${encodeURIComponent('ارتباط با سرور برقرار نشد. دوباره تلاش کنید.')}`,
      );
    }

    if (!response.ok) {
      const message =
        typeof responseBody.message === 'string'
          ? responseBody.message
          : 'ثبت رزرو انجام نشد. اطلاعات واردشده را بررسی کنید.';

      redirect(
        `/booking/${flightId}?error=${encodeURIComponent(message)}`,
      );
    }

    const booking = responseBody.data ?? responseBody;
    const reference = booking.reference;

    if (!reference) {
      redirect(
        `/booking/${flightId}?error=${encodeURIComponent('رزرو ثبت شد، اما شماره پیگیری دریافت نشد.')}`,
      );
    }

    redirect(
      `/booking/${flightId}?reference=${encodeURIComponent(reference)}`,
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-5 py-12">
      <Link
        href="/flights"
        className="text-sm font-medium text-pine-800 hover:text-berry"
      >
        ← بازگشت به نتایج پرواز
      </Link>

      <h1 className="mt-6 font-display text-3xl text-pine-900">
        رزرو بلیط هواپیما
      </h1>

      {query.reference ? (
        <div className="mt-8 rounded-2xl border border-green-200 bg-green-50 p-6">
          <h2 className="text-xl font-bold text-green-800">
            رزرو با موفقیت ثبت شد
          </h2>
          <p className="mt-3 text-green-800">
            شماره پیگیری:
          </p>
          <p
            dir="ltr"
            className="mt-2 text-2xl font-bold tracking-wider text-green-900"
          >
            {query.reference}
          </p>
          <p className="mt-4 text-sm text-green-800">
            این رزرو در وضعیت انتظار پرداخت قرار دارد.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-full bg-pine-900 px-6 py-3 text-white"
          >
            بازگشت به صفحه اصلی
          </Link>
        </div>
      ) : loadError || !flight ? (
        <div className="mt-8 rounded-xl bg-white p-6">
          <p className="text-berry">
            {loadError || 'پرواز موردنظر پیدا نشد.'}
          </p>
        </div>
      ) : (
        <>
          <div className="mt-8 rounded-2xl border border-frost bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-pine-900">
              اطلاعات پرواز
            </h2>

            <div className="mt-5 grid gap-6 md:grid-cols-3">
              <div>
                <p className="text-sm text-pine-800">مبدأ</p>
                <p className="mt-1 text-xl font-bold">
                  {flight.origin.cityFa}
                </p>
                <p className="text-sm text-pine-800">
                  {flight.origin.iata}
                </p>
                <p className="mt-2 text-2xl font-bold">
                  {formatTime(flight.departureAt)}
                </p>
              </div>

              <div className="text-center">
                <p className="text-sm text-pine-800">تاریخ پرواز</p>
                <p className="mt-2 font-bold">
                  {formatDate(flight.departureAt)}
                </p>
                <p className="mt-4 text-sm text-pine-800">
                  {flight.airline.nameFa}
                </p>
                <p className="text-sm text-pine-800">
                  شماره پرواز: {flight.flightNumber}
                </p>
              </div>

              <div>
                <p className="text-sm text-pine-800">مقصد</p>
                <p className="mt-1 text-xl font-bold">
                  {flight.destination.cityFa}
                </p>
                <p className="text-sm text-pine-800">
                  {flight.destination.iata}
                </p>
                <p className="mt-2 text-2xl font-bold">
                  {formatTime(flight.arrivalAt)}
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-frost pt-5">
              <div className="flex flex-wrap justify-between gap-3">
                <span className="text-sm text-pine-800">
                  آژانس: {flight.agency.name}
                </span>
                <span className="text-sm text-pine-800">
                  صندلی موجود: {flight.availableSeats.toLocaleString('fa-IR')}
                </span>
              </div>
              <p className="mt-4 text-xl font-bold text-berry">
                قیمت هر بزرگسال: {formatPrice(flight.priceToman)}
              </p>
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-frost bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-pine-900">
              اطلاعات مسافر
            </h2>

            {!accessToken ? (
              <div className="mt-5 rounded-lg bg-amber-50 p-4">
                <p className="text-sm text-amber-900">
                  برای ثبت رزرو ابتدا باید وارد حساب کاربری شوید.
                </p>
                <Link
                  href="/login"
                  className="mt-4 inline-block rounded-full bg-berry px-6 py-2 text-white"
                >
                  ورود به حساب
                </Link>
              </div>
            ) : (
              <form action={createBooking} className="mt-6 grid gap-5">
                <div className="grid gap-5 md:grid-cols-2">
                  <label className="grid gap-2 text-sm font-medium">
                    نام انگلیسی
                    <input
                      name="firstNameEn"
                      required
                      minLength={2}
                      maxLength={40}
                      pattern="[A-Za-z ]{2,40}"
                      dir="ltr"
                      placeholder="John"
                      className="rounded-lg border border-frost px-3 py-3"
                    />
                  </label>

                  <label className="grid gap-2 text-sm font-medium">
                    نام خانوادگی انگلیسی
                    <input
                      name="lastNameEn"
                      required
                      minLength={2}
                      maxLength={40}
                      pattern="[A-Za-z ]{2,40}"
                      dir="ltr"
                      placeholder="Smith"
                      className="rounded-lg border border-frost px-3 py-3"
                    />
                  </label>

                  <label className="grid gap-2 text-sm font-medium">
                    جنسیت
                    <select
                      name="gender"
                      required
                      defaultValue=""
                      className="rounded-lg border border-frost px-3 py-3"
                    >
                      <option value="" disabled>
                        انتخاب کنید
                      </option>
                      <option value="MALE">مرد</option>
                      <option value="FEMALE">زن</option>
                    </select>
                  </label>

                  <label className="grid gap-2 text-sm font-medium">
                    تاریخ تولد
                    <input
                      name="birthDate"
                      type="date"
                      required
                      className="rounded-lg border border-frost px-3 py-3"
                    />
                  </label>

                  <label className="grid gap-2 text-sm font-medium">
                    کد ملی
                    <input
                      name="nationalId"
                      inputMode="numeric"
                      pattern="[0-9]{10}"
                      maxLength={10}
                      dir="ltr"
                      placeholder="Optional"
                      className="rounded-lg border border-frost px-3 py-3"
                    />
                  </label>

                  <label className="grid gap-2 text-sm font-medium">
                    شماره پاسپورت
                    <input
                      name="passportNo"
                      minLength={6}
                      maxLength={12}
                      pattern="[A-Za-z0-9]{6,12}"
                      dir="ltr"
                      placeholder="Optional"
                      className="rounded-lg border border-frost px-3 py-3"
                    />
                  </label>
                </div>

                {query.error ? (
                  <p
                    role="alert"
                    className="rounded-lg bg-red-50 p-4 text-sm text-red-700"
                  >
                    {query.error}
                  </p>
                ) : null}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-frost pt-5">
                  <div>
                    <p className="text-sm text-pine-800">
                      مبلغ قابل پرداخت
                    </p>
                    <p className="mt-1 text-xl font-bold text-berry">
                      {formatPrice(flight.priceToman)}
                    </p>
                  </div>

                  <button
                    type="submit"
                    className="rounded-full bg-berry px-8 py-3 font-bold text-white hover:bg-berry-dark"
                  >
                    ثبت رزرو
                  </button>
                </div>
              </form>
            )}
          </div>
        </>
      )}
    </section>
  );
}
