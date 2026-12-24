'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { internalStaffHeaders } from '@/components/internal-orders/InternalStaffBar';
import { Button } from '@/components/ui/Button';

export function InternalOrderManualSerialEditor({
  orderId,
  initialValue,
}: {
  orderId: string;
  initialValue: string | null;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const dirty = value.trim() !== (initialValue ?? '').trim();

  async function save() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(
        `/api/admin/internal-orders/orders/${orderId}/manual-serial`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...internalStaffHeaders(),
          },
          body: JSON.stringify({
            manualSerial: value.trim() ? value.trim() : null,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Неуспешно зачувување');
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError('Грешка при зачувување.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-2 max-w-sm">
      <label className="block text-xs font-medium uppercase tracking-wide text-ink-500">
        Реден број
      </label>
      <FieldRow>
        <input
          type="text"
          inputMode="numeric"
          maxLength={32}
          placeholder="на пр. 15"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setSaved(false);
          }}
          className="min-w-0 flex-1 rounded-md border border-ink-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-500"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          loading={saving}
          disabled={!dirty || saving}
          onClick={() => void save()}
        >
          Зачувај
        </Button>
      </FieldRow>
      <p className="mt-1 text-xs text-ink-500">Рачно — за ваша евиденција (независно од бројот на нарачката).</p>
      {error ? <p className="mt-1 text-sm text-red-600">{error}</p> : null}
      {saved && !error ? (
        <p className="mt-1 text-sm text-emerald-700" role="status">
          Зачувано.
        </p>
      ) : null}
    </div>
  );
}

function FieldRow({ children }: { children: ReactNode }) {
  return <div className="mt-1 flex flex-wrap gap-2">{children}</div>;
}