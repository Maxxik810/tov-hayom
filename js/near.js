// "קרוב אליי" (15.12.2026): sort by distance, in the browser only.
// The user's location is never sent, saved or given to the AI. Pure functions, so tests run them.
const R = 6371; // km
const rad = d => (d * Math.PI) / 180;
const hasCoords = p => Number.isFinite(p?.lat) && Number.isFinite(p?.lng);

// Straight-line distance in km (haversine)
export function distanceKm(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Places with coordinates from near to far, then places without coordinates in their old order.
// Returns { list, km: Map(id -> km) }. Does not change the input.
export function sortByDistance(places, origin) {
  const km = new Map();
  if (!origin || !hasCoords(origin)) return { list: [...places], km };
  for (const p of places) if (hasCoords(p)) km.set(p.id, distanceKm(origin, p));
  const withKm = places.filter(p => km.has(p.id)).sort((a, b) => km.get(a.id) - km.get(b.id));
  const without = places.filter(p => !km.has(p.id));
  return { list: [...withKm, ...without], km };
}

// Text for the card
export function distanceText(km) {
  if (!Number.isFinite(km)) return '';
  if (km < 1) return 'פחות מק"מ ממך';
  return `כ-${Math.round(km)} ק"מ ממך`;
}
