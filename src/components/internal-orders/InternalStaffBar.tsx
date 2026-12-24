'use client';

import { useEffect, useState } from 'react';

const STORAGE_KEY = 'print8_internal_staff_id';

export function getStoredStaffId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(STORAGE_KEY);
}

export function internalStaffHeaders(): HeadersInit {
  const id = getStoredStaffId();
  return id ? { 'x-internal-staff-id': id } : {};
}

type Staff = { id: string; displayName: string };

export function InternalStaffBar() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [selected, setSelected] = useState('');

  useEffect(() => {
    const saved = getStoredStaffId();
    if (saved) setSelected(saved);

    fetch('/api/admin/internal-orders/staff')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.staff)) {
          setStaff(
            data.staff.map((s: { id: string; display_name?: string; displayName?: string }) => ({
              id: s.id,
              displayName: s.displayName ?? s.display_name ?? s.id,
            })),
          );
        }
      })
      .catch(() => {});
  }, []);

  function onChange(id: string) {
    setSelected(id);
    if (id) {
      window.localStorage.setItem(STORAGE_KEY, id);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm">
      <span className="text-ink-600">Работи:</span>
      <select
        className="min-w-[12rem] rounded-md border border-ink-300 bg-white px-2 py-1.5 text-ink-900"
        value={selected}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Избор на вработен"
      >
        <option value="">— изберете —</option>
        {staff.map((s) => (
          <option key={s.id} value={s.id}>
            {s.displayName}
          </option>
        ))}
      </select>
    </div>
  );
}