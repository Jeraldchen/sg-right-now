// Distance and "what's near here" helpers. Everything in the app uses
// { lat, lng } objects — the API layer converts every source into this shape.

// Haversine formula: straight-line distance in km between two points on a sphere.
export function distanceKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Returns items sorted by distance from `place`, each with a `km` field added.
// `maxKm` drops anything too far away; `limit` caps how many come back.
export function nearest(items, place, { maxKm = Infinity, limit = Infinity } = {}) {
  return items
    .map((item) => ({ ...item, km: distanceKm(place, item) }))
    .filter((item) => item.km <= maxKm)
    .sort((x, y) => x.km - y.km)
    .slice(0, limit);
}

export function formatDistance(km) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}
