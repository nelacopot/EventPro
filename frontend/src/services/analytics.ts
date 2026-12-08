const DAY_MS = 24 * 60 * 60 * 1000;
export const DEFAULT_RANGE_DAYS = 30;

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Last 30 days ending today (UTC), matching the backend default. */
export function defaultRange(now: Date): { from: string; to: string } {
  return {
    from: dayKey(new Date(now.getTime() - (DEFAULT_RANGE_DAYS - 1) * DAY_MS)),
    to: dayKey(now),
  };
}

/** Maps values to bar heights in 0..maxHeight; the largest value fills maxHeight. All-zero input gives zeros. */
export function scaleBars(values: number[], maxHeight: number): number[] {
  const max = Math.max(0, ...values);
  if (max === 0) return values.map(() => 0);
  return values.map(value => (value > 0 ? Math.max(1, Math.round((value / max) * maxHeight)) : 0));
}

/** "2026-03-05" -> "5.3." */
export function shortDayLabel(day: string): string {
  const [, month, date] = day.split("-");
  if (!month || !date) return day;
  return `${Number(date)}.${Number(month)}.`;
}

export function totalCount(rows: { count: number }[]): number {
  return rows.reduce((sum, row) => sum + row.count, 0);
}
