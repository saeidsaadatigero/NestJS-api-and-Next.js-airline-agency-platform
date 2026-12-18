// apps/web/src/components/Header.tsx
import Link from 'next/link';
import { PlaneTakeoff } from 'lucide-react';

export function Header() {
  return (
    <header className="bg-pine-950 text-snow">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl">
          <PlaneTakeoff className="size-6 text-gold" aria-hidden="true" />
          آسمان‌یار
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/flights" className="hover:text-gold">
            جستجوی پرواز
          </Link>
          <Link
            href="/login"
            className="rounded-full bg-berry px-5 py-2 font-medium text-white hover:bg-berry-dark"
          >
            ورود
          </Link>
        </nav>
      </div>
    </header>
  );
}
