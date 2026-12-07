// The service area: provinces where Hitchload takes orders, trips and drivers (SERVICE_PROVINCES, Alberta for now).
import { HttpError } from './errors.js';

// rough boxes, to catch a place whose province does not match its coordinates
const BOX: Record<string, [number, number, number, number]> = {
  AB: [48.9, 60.1, -120.1, -109.9],
  BC: [48.2, 60.1, -139.1, -114.0],
  SK: [48.9, 60.1, -110.1, -101.3],
  MB: [48.9, 60.1, -102.1, -88.9],
  ON: [41.6, 56.9, -95.2, -74.3],
  QC: [44.9, 62.6, -79.8, -57.1],
};

export function inServiceArea(provinces: string[], p: { province: string; lat?: number; lng?: number }): boolean {
  const prov = p.province.toUpperCase();
  if (!provinces.includes(prov)) return false;
  const b = BOX[prov];
  if (!b || p.lat === undefined || p.lng === undefined) return true;
  return p.lat >= b[0] && p.lat <= b[1] && p.lng >= b[2] && p.lng <= b[3];
}

export function assertServiceArea(provinces: string[], ...places: { province: string; lat?: number; lng?: number }[]) {
  if (places.every((p) => inServiceArea(provinces, p))) return;
  throw new HttpError(400, 'outside_service_area', `Hitchload works in ${provinces.join(', ')} only for now`);
}
