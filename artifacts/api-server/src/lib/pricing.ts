// DiagAuto pricing: €29 base + €0.50/km over 20km, result in euro cents

const BASE_FEE_CENTS = 2900; // €29.00
const FREE_KM = 20;
const RATE_PER_KM_CENTS = 50; // €0.50 per km

export interface PriceBreakdown {
  baseFeeCents: number;
  distanceFeeCents: number;
  totalCents: number;
}

export function calculatePrice(distanceKm: number): PriceBreakdown {
  const extraKm = Math.max(0, distanceKm - FREE_KM);
  const distanceFeeCents = Math.round(extraKm * RATE_PER_KM_CENTS);
  const totalCents = BASE_FEE_CENTS + distanceFeeCents;
  return {
    baseFeeCents: BASE_FEE_CENTS,
    distanceFeeCents,
    totalCents,
  };
}

// Haversine formula to compute distance in km between two lat/lng points
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}
