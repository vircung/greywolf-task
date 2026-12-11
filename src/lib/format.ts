export function formatAmount(value: number, currency: string): string {
  return new Intl.NumberFormat('pl-PL', { style: 'currency', currency }).format(
    value,
  );
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  // V8 rolls impossible days over (2026-02-30 -> March 2), so require a round trip.
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso)
    return iso;
  // UTC: an ISO date parses as UTC midnight, local time could shift the day.
  return new Intl.DateTimeFormat('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
