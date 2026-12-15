// Day plan in the chat (15.12.2026). Pure functions, so tests run them without a browser.
// plan = { visit: [...], food: [...] } from the server, already verified and in one area.

// Morning: the first place. Afternoon: the first other place of a different type, else any other place.
export function firstPlan(plan) {
  const visit = plan.visit ?? [];
  const morning = visit[0] ?? null;
  const afternoon = visit.find(p => p !== morning && p.category !== morning?.category)
    ?? visit.find(p => p !== morning) ?? null;
  return { morning, lunch: (plan.food ?? [])[0] ?? null, afternoon };
}

// The next option after `current`, never one that is already in another slot
export function nextOption(options, current, taken = []) {
  const takenIds = new Set(taken.filter(Boolean).map(p => p.id));
  const start = options.findIndex(p => p.id === current?.id);
  for (let step = 1; step <= options.length; step += 1) {
    const candidate = options[(start + step) % options.length];
    if (!takenIds.has(candidate.id)) return candidate;
  }
  return current;
}
