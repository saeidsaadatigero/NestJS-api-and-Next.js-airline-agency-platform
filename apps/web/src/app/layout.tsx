// apps/web/src/app/layout.tsx
import type { Metadata } from 'next';
import { Lalezar, Vazirmatn } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

const vazir = Vazirmatn({ subsets: ['arabic', 'latin'], variable: '--font-vazir', display: 'swap' });
const lalezar = Lalezar({ subsets: ['arabic', 'latin'], weight: '400', variable: '--font-lalezar', display: 'swap' });

export const metadata: Metadata = {
  title: 'آسمان‌یار | رزرو بلیط هواپیما',
  description: 'جستجو و رزرو بلیط هواپیما از چند آژانس در یک مکان',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={vazir.variable + ' ' + lalezar.variable}>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
