// apps/web/src/components/SearchForm.tsx
'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { CalendarDays, PlaneLanding, PlaneTakeoff, Search, Users } from 'lucide-react';
import { AIRPORTS } from '@/lib/airports';

const FIELD =
  'w-full rounded-lg border border-frost bg-white px-3 py-2.5 text-ink';

export function SearchForm() {
  const router = useRouter();
  const [from, setFrom] = useState('IKA');
  const [to, setTo] = useState('IST');
  const [date, setDate] = useState('');
  const [adults, setAdults] = useState('1');

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const qs = new URLSearchParams({ from, to, adults });
    if (date) qs.set('date', date);
    router.push('/flights?' + qs.toString());
  }

  return (
    <form
      onSubmit={onSubmit}
      className="relative grid gap-4 rounded-2xl bg-snow p-6 text-ink shadow-xl md:grid-cols-[1fr_1fr_auto] md:gap-0 md:p-0"
    >
      <div className="grid gap-4 md:col-span-2 md:grid-cols-2 md:p-6">
        <label className="grid gap-1.5 text-sm font-medium">
          <span className="flex items-center gap-1.5">
            <PlaneTakeoff className="size-4 text-berry" aria-hidden="true" />
            مبدا
          </span>
          <select className={FIELD} value={from} onChange={(e) => setFrom(e.target.value)}>
            {AIRPORTS.map((a) => (
              <option key={a.iata} value={a.iata}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          <span className="flex items-center gap-1.5">
            <PlaneLanding className="size-4 text-berry" aria-hidden="true" />
            مقصد
          </span>
          <select className={FIELD} value={to} onChange={(e) => setTo(e.target.value)}>
            {AIRPORTS.map((a) => (
              <option key={a.iata} value={a.iata}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-4 text-berry" aria-hidden="true" />
            تاریخ رفت
          </span>
          <input className={FIELD} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          <span className="flex items-center gap-1.5">
            <Users className="size-4 text-berry" aria-hidden="true" />
            تعداد بزرگسال
          </span>
          <select className={FIELD} value={adults} onChange={(e) => setAdults(e.target.value)}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={String(n)}>
                {n.toLocaleString('fa-IR')} نفر
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="relative flex items-center justify-center border-dashed border-gold md:border-r-2 md:px-8">
        <span className="absolute -top-3 right-[-13px] hidden size-6 rounded-full bg-pine-900 md:block" aria-hidden="true" />
        <span className="absolute -bottom-3 right-[-13px] hidden size-6 rounded-full bg-pine-900 md:block" aria-hidden="true" />
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-full bg-berry px-8 py-3 font-bold text-white hover:bg-berry-dark md:w-auto"
        >
          <Search className="size-5" aria-hidden="true" />
          جستجوی پرواز
        </button>
      </div>
    </form>
  );
}
