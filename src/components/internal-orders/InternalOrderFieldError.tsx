import { cn } from '@/lib/utils';

export function fieldErrorClass(hasError: boolean) {
  return cn(
    hasError && 'border-red-500 bg-red-50/40 ring-1 ring-red-300 focus:ring-red-400',
  );
}

export function InternalOrderFieldError({
  message,
  id,
}: {
  message?: string;
  id?: string;
}) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm text-red-600" role="alert">
      {message}
    </p>
  );
}

export function InternalOrderFormAlert({
  summary,
  fields,
}: {
  summary: string;
  fields: Record<string, string>;
}) {
  const items = Object.values(fields);
  if (!summary?.trim() && items.length === 0) return null;

  return (
    <div
      className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
      role="alert"
      aria-live="polite"
    >
      <p className="font-semibold">{summary}</p>
      {items.length > 1 ? (
        <ul className="mt-2 list-inside list-disc space-y-0.5">
          {items.map((msg) => (
            <li key={msg}>{msg}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}