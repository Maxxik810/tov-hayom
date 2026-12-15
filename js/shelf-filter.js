// Shelf filter by city and type (15.12.2026). Pure functions, so tests run them without a browser.
// kind: 'visit' | 'food'. area / category: an id, or 'all'.
const FOOD = 'food';

export const matchesKind = (p, kind) => (kind === 'food') === (p.category === FOOD);

export function filterShelf(places, { kind = 'visit', area = 'all', category = 'all' } = {}) {
  return places.filter(p =>
    matchesKind(p, kind) &&
    (area === 'all' || p.area === area) &&
    (kind === 'food' || category === 'all' || p.category === category));
}

// The chips to show: only values that have at least one place in the chosen kind, in a fixed order.
export function chipValues(places, kind, field, order) {
  const present = new Set(places.filter(p => matchesKind(p, kind)).map(p => p[field]));
  return order.filter(id => present.has(id));
}
