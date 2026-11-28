import { createContext, useContext } from 'react';

declare const __GMP_ENV_KEY__: string | undefined;

export const GOOGLE_MAPS_API_KEY: string =
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
  (typeof __GMP_ENV_KEY__ !== 'undefined' ? __GMP_ENV_KEY__ : '') ||
  '';

export const GMP_ATTRIBUTION_IDS: string[] = ['gmp_mcp_codeassist_v1_aistudio'];
export const GMP_MAP_ID = 'DEMO_MAP_ID';

export interface MapsContextValue {
  hasMapsKey: boolean;
  quotaExceeded: boolean;
}

export const MapsContext = createContext<MapsContextValue>({
  hasMapsKey: Boolean(GOOGLE_MAPS_API_KEY),
  quotaExceeded: false,
});

export function useMapsConfig(): MapsContextValue {
  return useContext(MapsContext);
}

export function triggerQuotaExceeded(): void {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
}

export function isQuotaError(err: unknown): boolean {
  if (!err) return false;
  const raw =
    typeof err === 'string'
      ? err
      : err instanceof Error
      ? `${err.name} ${err.message}`
      : JSON.stringify(err);
  const upper = raw.toUpperCase();
  return (
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('OVER_QUERY_LIMIT') ||
    upper.includes('OVERQUOTAMAPERROR') ||
    upper.includes('QUOTAEXCEEDEDERROR') ||
    upper.includes('QUOTA') ||
    upper.includes('429')
  );
}

export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export function parseCoordinates(
  coordStr: string
): google.maps.LatLngLiteral | null {
  const match = coordStr.match(
    /([0-9]+(?:\.[0-9]+)?)\s*°?\s*([NS])\s*,\s*([0-9]+(?:\.[0-9]+)?)\s*°?\s*([EW])/i
  );
  if (!match) return null;
  const lat = parseFloat(match[1]) * (match[2].toUpperCase() === 'S' ? -1 : 1);
  const lng = parseFloat(match[3]) * (match[4].toUpperCase() === 'W' ? -1 : 1);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return { lat, lng };
}
