// apps/web/src/app/login/page.tsx
'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError('ایمیل یا رمز عبور درست نیست.');
        return;
      }
      router.push('/');
      router.refresh();
    } catch {
      setError('اتصال به سرور برقرار نشد. مطمئن شوید API اجرا شده است.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto max-w-md px-5 py-16">
      <h1 className="font-display text-4xl text-pine-900">ورود به حساب</h1>
      <form onSubmit={onSubmit} className="mt-8 grid gap-5 rounded-2xl bg-white p-6 shadow">
        <label className="grid gap-1.5 text-sm font-medium">
          ایمیل
          <input
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-frost px-3 py-2.5"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          رمز عبور
          <input
            type="password"
            required
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg border border-frost px-3 py-2.5"
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm text-berry">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={loading}
          className="rounded-full bg-berry px-6 py-3 font-bold text-white hover:bg-berry-dark disabled:opacity-60"
        >
          {loading ? 'در حال ورود' : 'ورود'}
        </button>
      </form>
    </section>
  );
}
