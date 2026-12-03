/** Vercel production deployment (not preview). */
export function isVercelProduction(): boolean {
  return process.env.VERCEL_ENV === 'production';
}

/** Railway production service (RAILWAY_ENVIRONMENT=production). */
export function isRailwayProduction(): boolean {
  return process.env.RAILWAY_ENVIRONMENT === 'production';
}

/** Managed host production — Vercel or Railway. */
export function isHostedProduction(): boolean {
  return isVercelProduction() || isRailwayProduction();
}

/** Public hostname Railway assigns to the service (no scheme). */
export function getRailwayPublicHost(): string | null {
  const raw = process.env.RAILWAY_PUBLIC_DOMAIN?.trim();
  if (!raw) return null;
  return raw.replace(/^https?:\/\//, '').replace(/\/$/, '');
}