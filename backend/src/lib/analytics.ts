export const DEFAULT_RANGE_DAYS = 30;
export const MAX_RANGE_DAYS = 366;

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type RangeResult =
  | { ok: true; from: string; to: string }
  | { ok: false; message: string };

/** Returns the UTC calendar day of a date as "YYYY-MM-DD". */
export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseDay(value: string): Date | null {
  if (!DAY_PATTERN.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || dayKey(date) !== value ? null : date;
}

/**
 * Validates an optional day range. Missing bounds default to the last
 * DEFAULT_RANGE_DAYS days ending today (UTC).
 */
export function resolveRange(from: string | undefined, to: string | undefined, now: Date): RangeResult {
  const toDate = to === undefined ? parseDay(dayKey(now)) : parseDay(to);
  if (!toDate) return { ok: false, message: "Invalid 'to' date. Use YYYY-MM-DD." };
  const fromDate = from === undefined
    ? new Date(toDate.getTime() - (DEFAULT_RANGE_DAYS - 1) * DAY_MS)
    : parseDay(from);
  if (!fromDate) return { ok: false, message: "Invalid 'from' date. Use YYYY-MM-DD." };
  if (fromDate > toDate) return { ok: false, message: "'from' must not be after 'to'." };
  const days = Math.round((toDate.getTime() - fromDate.getTime()) / DAY_MS) + 1;
  if (days > MAX_RANGE_DAYS) {
    return { ok: false, message: `Range must not exceed ${MAX_RANGE_DAYS} days.` };
  }
  return { ok: true, from: dayKey(fromDate), to: dayKey(toDate) };
}

/** Counts dates per UTC day; returns one row for every day from..to (inclusive), zero-filled. */
export function countByDay(dates: Date[], from: string, to: string): { date: string; count: number }[] {
  const start = parseDay(from);
  const end = parseDay(to);
  if (!start || !end || start > end) return [];
  const counts = new Map<string, number>();
  for (const date of dates) {
    const key = dayKey(date);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const rows: { date: string; count: number }[] = [];
  for (let time = start.getTime(); time <= end.getTime(); time += DAY_MS) {
    const key = dayKey(new Date(time));
    rows.push({ date: key, count: counts.get(key) ?? 0 });
  }
  return rows;
}

/** Share of confirmed reservations in capacity, rounded to a whole percent; 0 without capacity. */
export function occupancyPercent(reserved: number, capacity: number): number {
  if (!(capacity > 0) || !(reserved > 0)) return 0;
  return Math.round((reserved / capacity) * 100);
}

/** Orders talks by reservations (descending); ties by title (case-insensitive), then id. */
export function rankTalksByPopularity<T extends { id: string; title: string; reserved: number }>(talks: T[]): T[] {
  return [...talks].sort((a, b) =>
    b.reserved - a.reserved
    || a.title.localeCompare(b.title, "en", { sensitivity: "base" })
    || a.id.localeCompare(b.id));
}
