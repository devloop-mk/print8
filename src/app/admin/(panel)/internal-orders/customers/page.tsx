import Link from 'next/link';
import { listCustomers } from '@/lib/internal-orders/db';
import { internalOrderLabels } from '@/lib/internal-orders/labels';

export default async function InternalCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const params = await searchParams;
  let customers: Awaited<ReturnType<typeof listCustomers>> = [];
  let error: string | null = null;
  try {
    customers = await listCustomers(params.search);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Грешка';
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-ink-900">{internalOrderLabels.customers}</h1>
      <form className="flex gap-2">
        <input
          name="search"
          defaultValue={params.search ?? ''}
          placeholder="Име или телефон"
          className="min-w-[14rem] flex-1 rounded-md border border-ink-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-lg border-2 border-brand-700 bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Пребарај
        </button>
      </form>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200 bg-white">
        {customers.map((c) => (
          <li key={c.id} className="px-4 py-3">
            <Link
              href={`/admin/internal-orders/customers/${c.id}`}
              className="block rounded-lg hover:bg-brand-50/60 -mx-2 px-2 py-1"
            >
              <p className="font-medium text-brand-900">{c.fullName}</p>
              <p className="text-sm text-ink-500">
                {[c.phone, c.instagramUsername].filter(Boolean).join(' · ') || '—'}
              </p>
            </Link>
          </li>
        ))}
        {customers.length === 0 && !error && (
          <li className="px-4 py-8 text-center text-sm text-ink-500">
            Нема клиенти — се креираат при потврда на нарачка.
          </li>
        )}
      </ul>
    </div>
  );
}