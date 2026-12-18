// apps/web/src/app/booking/payment-result/page.tsx
import Link from 'next/link';

type SearchParams = Promise<{
  status?: string;
  reference?: string;
  refId?: string;
}>;

export default async function PaymentResultPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const successful = params.status === 'success';

  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <section className="rounded-3xl bg-white p-8 text-center shadow-lg">
        <div
          className={
            'mx-auto flex h-16 w-16 items-center justify-center rounded-full text-3xl ' +
            (successful
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700')
          }
        >
          {successful ? '✓' : '×'}
        </div>

        <h1 className="mt-5 text-2xl font-bold text-pine-900">
          {successful
            ? 'پرداخت با موفقیت تأیید شد'
            : 'پرداخت انجام نشد'}
        </h1>

        <p className="mt-3 leading-8 text-gray-600">
          {successful
            ? 'وضعیت رزرو شما به‌روزرسانی شد. کد پیگیری را برای مراجعات بعدی نگه دارید.'
            : 'پرداخت تأیید نشد یا توسط شما لغو شد. وضعیت رزرو را در صفحه پیگیری بررسی کنید.'}
        </p>

        {params.reference && (
          <p className="mt-4 font-mono text-lg" dir="ltr">
            {params.reference}
          </p>
        )}

        {params.refId && (
          <p className="mt-2 text-sm text-gray-500">
            کد تراکنش:
            <span dir="ltr"> {params.refId}</span>
          </p>
        )}

        <Link
          href={
            params.reference
              ? '/booking/confirmation/' +
                encodeURIComponent(params.reference)
              : '/'
          }
          className="mt-7 inline-block rounded-full bg-berry px-6 py-3 font-bold text-white"
        >
          مشاهده وضعیت رزرو
        </Link>
      </section>
    </main>
  );
}