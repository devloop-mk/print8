import type { NextRequest } from 'next/server';

export function staffIdFromRequest(request: NextRequest): string | null {
  const value = request.headers.get('x-internal-staff-id')?.trim();
  return value || null;
}