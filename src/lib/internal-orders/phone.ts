export function normalizePhoneMk(value: string | null | undefined): string | null {
  if (!value) return null;
  const digits = value.replace(/\D/g, '');
  if (digits.length < 8) return null;
  if (digits.startsWith('389')) {
    return digits;
  }
  if (digits.startsWith('0')) {
    return `389${digits.slice(1)}`;
  }
  return digits;
}