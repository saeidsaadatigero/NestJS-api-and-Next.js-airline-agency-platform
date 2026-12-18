// apps/web/src/app/flights/page.tsx
import Link from 'next/link';
import { searchFlights, type FlightDto } from '@/lib/api';
import { SearchForm } from '@/components/SearchForm';

type SearchParams = Promise<Record<string, string | undefined>>;

const TZ = 'Asia/Tehran';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
}

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString('fa-IR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
}

function formatDuration(from: string, to: string): string {
  const minutes = Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h.toLocaleString('fa-IR') + ' ساعت' + (m ? ' و ' + m.toLocaleString('fa-IR') + ' دقیقه' : '');
}

function FlightRow({ flight }: { flight: FlightDto }) {
  return (
    <li className="grid gap-4 rounded-xl border border-frost bg-white p-5 md:grid-cols-[1fr_2fr_auto] md:items-center">
      <div>
        <p className="font-bold text-pine-900">{flight.airline.nameFa}</p>
        <p className="text-sm text-pine-800">
          پرواز {flight.flightNumber} | {flight.agency.name}
        </p>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-center">
          <p className="text-2xl font-bold">{formatTime(flight.departureAt)}</p>
          <p className="text-sm text-pine-800">{flight.origin.cityFa}</p>
        </div>
        <div className="flex-1 text-center text-xs text-pine-800">
          <div className="border-t-2 border-dashed border-gold" />
          <p className="mt-1">{formatDuration(flight.departureAt, flight.arrivalAt)}</p>
          <p>{formatDay(flight.departureAt)}</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold">{formatTime(flight.arrivalAt)}</p>
          <p className="text-sm text-pine-800">{flight.destination.cityFa}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 md:flex-col md:items-end">
        <div className="text-left md:text-right">
          <p className="text-xl font-bold text-berry">{flight.priceToman.toLocaleString('fa-IR')} تومان</p>
          <p className="text-xs text-pine-800">{flight.availableSeats.toLocaleString('fa-IR')} صندلی باقی‌مانده</p>
        </div>
        <Link href={'/booking/' + flight.id} className="rounded-full bg-berry px-6 py-2 font-medium text-white hover:bg-berry-dark">
          انتخاب پرواز
        </Link>
      </div>
    </li>
  );
}

export default async function FlightsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  let flights: FlightDto[] = [];
  let failed = false;

  try {
    flights = await searchFlights({ from: sp.from, to: sp.to, date: sp.date, adults: sp.adults });
  } catch {
    failed = true;
  }

  return (
    <>
      <section className="bg-pine-900 py-8">
        <div className="mx-auto max-w-6xl px-5">
          <SearchForm />
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-10">
        <h1 className="font-display text-3xl text-pine-900">نتیجه جستجوی پرواز</h1>
        {failed ? (
          <p className="mt-6 rounded-lg bg-white p-5">
            سرویس جستجو در دسترس نیست. مطمئن شوید API روی پورت ۴۰۰۰ اجرا شده است.
          </p>
        ) : flights.length === 0 ? (
          <p className="mt-6 rounded-lg bg-white p-5">
            پروازی با این مشخصات پیدا نشد. تاریخ را تغییر دهید یا فرودگاه دیگری را امتحان کنید.
          </p>
        ) : (
          <ul className="mt-6 grid gap-4">
            {flights.map((f) => (
              <FlightRow key={f.id} flight={f} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
