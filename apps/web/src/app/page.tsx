// apps/web/src/app/page.tsx
import Link from 'next/link';
import { Gift, Headset, ShieldCheck, Snowflake, Tag } from 'lucide-react';
import { Snowfall } from '@/components/Snowfall';
import { SearchForm } from '@/components/SearchForm';
import { DESTINATIONS, HERO_IMAGE } from '@/lib/images';

export default function HomePage() {
  const [featured, ...others] = DESTINATIONS;

  return (
    <>
      <section className="relative isolate overflow-hidden bg-pine-900 text-snow">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={HERO_IMAGE} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-25" />
        <Snowfall />
        <div className="mx-auto max-w-6xl px-5 pb-20 pt-16 md:pt-24">
          <p className="flex items-center gap-2 text-gold">
            <Snowflake className="size-5" aria-hidden="true" />
            از شب یلدا تا سال نو میلادی
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-tight md:text-7xl">
            این زمستان، آسمان برای سفر باز است
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-frost">
            پرواز چند آژانس را کنار هم ببینید، قیمت نهایی را قبل از پرداخت بدانید و بلیط خود را در چند دقیقه رزرو کنید.
          </p>
          <div className="mt-10">
            <SearchForm />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="font-display text-4xl text-pine-900">مقصدهای تعطیلات زمستان</h2>
        <p className="mt-2 text-pine-800">روی هر مقصد بزنید تا پروازهای نزدیک را ببینید.</p>

        <div className="mt-8 grid gap-4 md:grid-cols-3 md:grid-rows-2">
          <Link
            href={'/flights?from=' + featured.from + '&to=' + featured.to}
            className="group relative min-h-[26rem] overflow-hidden rounded-2xl md:row-span-2"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={featured.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-pine-950/85 via-pine-950/10 to-transparent" />
            <div className="absolute bottom-0 p-6 text-snow">
              <p className="text-sm text-frost">{featured.country}</p>
              <p className="font-display text-4xl">{featured.city}</p>
            </div>
          </Link>
          {others.map((d) => (
            <Link
              key={d.to}
              href={'/flights?from=' + d.from + '&to=' + d.to}
              className="group relative h-48 overflow-hidden rounded-xl md:h-auto"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-pine-950/80 to-transparent" />
              <div className="absolute bottom-0 p-4 text-snow">
                <p className="text-xs text-frost">{d.country}</p>
                <p className="font-display text-2xl">{d.city}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-pine-900 text-snow">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-14 md:grid-cols-[auto_1fr_auto]">
          <Gift className="size-14 text-gold" aria-hidden="true" />
          <div>
            <h2 className="font-display text-3xl">یلدا، کریسمس و سال نو را کنار عزیزانتان باشید</h2>
            <p className="mt-2 max-w-2xl leading-8 text-frost">
              در روزهای پرتردد، صندلی‌ها زود پر می‌شوند. تاریخ دلخواه را انتخاب کنید و بلیط را ۱۵ دقیقه برای خودتان نگه دارید.
            </p>
          </div>
          <Link href="/flights" className="rounded-full bg-gold px-8 py-3 text-center font-bold text-pine-950 hover:bg-snow">
            دیدن همه پروازها
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-3">
        <div className="flex gap-4">
          <ShieldCheck className="mt-1 size-8 shrink-0 text-berry" aria-hidden="true" />
          <div>
            <h3 className="text-lg font-bold">قیمت نهایی پیش از پرداخت</h3>
            <p className="mt-1 leading-7 text-pine-800">مبلغ هر مسافر را قبل از رفتن به درگاه می‌بینید.</p>
          </div>
        </div>
        <div className="flex gap-4">
          <Tag className="mt-1 size-8 shrink-0 text-berry" aria-hidden="true" />
          <div>
            <h3 className="text-lg font-bold">چند آژانس، یک جستجو</h3>
            <p className="mt-1 leading-7 text-pine-800">پروازهای آژانس‌های مختلف در یک فهرست مرتب می‌شوند.</p>
          </div>
        </div>
        <div className="flex gap-4">
          <Headset className="mt-1 size-8 shrink-0 text-berry" aria-hidden="true" />
          <div>
            <h3 className="text-lg font-bold">پیگیری با کد رزرو</h3>
            <p className="mt-1 leading-7 text-pine-800">هر رزرو یک کد یکتا دارد که با آن پیگیری می‌کنید.</p>
          </div>
        </div>
      </section>
    </>
  );
}
