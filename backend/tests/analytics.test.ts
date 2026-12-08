import { describe, expect, it } from "vitest";
import {
  countByDay,
  dayKey,
  occupancyPercent,
  rankTalksByPopularity,
  resolveRange,
} from "../src/lib/analytics.js";

const NOW = new Date("2026-03-15T12:00:00Z");

describe("dayKey", () => {
  it("returns the UTC day of a date", () => {
    expect(dayKey(new Date("2026-03-15T23:59:59Z"))).toBe("2026-03-15");
  });
});

describe("resolveRange", () => {
  it("defaults to the last 30 days ending today", () => {
    expect(resolveRange(undefined, undefined, NOW)).toEqual({ ok: true, from: "2026-02-14", to: "2026-03-15" });
  });

  it("accepts an explicit range", () => {
    expect(resolveRange("2026-01-01", "2026-01-31", NOW)).toEqual({ ok: true, from: "2026-01-01", to: "2026-01-31" });
  });

  it("accepts a single-day range", () => {
    expect(resolveRange("2026-01-05", "2026-01-05", NOW).ok).toBe(true);
  });

  it("rejects a malformed date", () => {
    expect(resolveRange("15-03-2026", "2026-03-15", NOW).ok).toBe(false);
  });

  it("rejects a non-existent calendar day", () => {
    expect(resolveRange("2026-02-30", "2026-03-15", NOW).ok).toBe(false);
  });

  it("rejects from after to", () => {
    expect(resolveRange("2026-03-10", "2026-03-01", NOW).ok).toBe(false);
  });

  it("rejects a range longer than 366 days", () => {
    expect(resolveRange("2025-01-01", "2026-03-15", NOW).ok).toBe(false);
  });

  it("accepts a range of exactly 366 days", () => {
    expect(resolveRange("2024-01-01", "2024-12-31", NOW).ok).toBe(true);
  });
});

describe("countByDay", () => {
  it("fills days without entries with zero", () => {
    expect(countByDay([new Date("2026-03-02T10:00:00Z")], "2026-03-01", "2026-03-03")).toEqual([
      { date: "2026-03-01", count: 0 },
      { date: "2026-03-02", count: 1 },
      { date: "2026-03-03", count: 0 },
    ]);
  });

  it("counts several entries on the same day", () => {
    const dates = [new Date("2026-03-01T00:00:00Z"), new Date("2026-03-01T23:59:59Z")];
    expect(countByDay(dates, "2026-03-01", "2026-03-01")).toEqual([{ date: "2026-03-01", count: 2 }]);
  });

  it("ignores entries outside the range", () => {
    expect(countByDay([new Date("2026-04-01T10:00:00Z")], "2026-03-01", "2026-03-02").every(row => row.count === 0)).toBe(true);
  });

  it("returns an empty list for an empty or invalid range", () => {
    expect(countByDay([], "2026-03-05", "2026-03-01")).toEqual([]);
    expect(countByDay([], "bad", "2026-03-01")).toEqual([]);
  });

  it("includes both range bounds", () => {
    expect(countByDay([], "2026-02-27", "2026-03-02").map(row => row.date)).toEqual([
      "2026-02-27", "2026-02-28", "2026-03-01", "2026-03-02",
    ]);
  });
});

describe("occupancyPercent", () => {
  it("returns the rounded share of reservations in capacity", () => {
    expect(occupancyPercent(1, 3)).toBe(33);
  });

  it("returns 100 for a full room", () => {
    expect(occupancyPercent(40, 40)).toBe(100);
  });

  it("returns 0 when capacity is zero", () => {
    expect(occupancyPercent(5, 0)).toBe(0);
  });

  it("returns 0 for negative or NaN input", () => {
    expect(occupancyPercent(-1, 10)).toBe(0);
    expect(occupancyPercent(Number.NaN, 10)).toBe(0);
  });
});

describe("rankTalksByPopularity", () => {
  it("orders talks by reservations descending", () => {
    const ranked = rankTalksByPopularity([
      { id: "1", title: "A", reserved: 2 },
      { id: "2", title: "B", reserved: 9 },
    ]);
    expect(ranked.map(talk => talk.id)).toEqual(["2", "1"]);
  });

  it("breaks ties by title ignoring case", () => {
    const ranked = rankTalksByPopularity([
      { id: "1", title: "zebra", reserved: 5 },
      { id: "2", title: "Apple", reserved: 5 },
    ]);
    expect(ranked.map(talk => talk.title)).toEqual(["Apple", "zebra"]);
  });

  it("breaks full ties by id for a stable order", () => {
    const ranked = rankTalksByPopularity([
      { id: "b", title: "Same", reserved: 1 },
      { id: "a", title: "Same", reserved: 1 },
    ]);
    expect(ranked.map(talk => talk.id)).toEqual(["a", "b"]);
  });

  it("does not mutate the input", () => {
    const input = [{ id: "1", title: "A", reserved: 1 }, { id: "2", title: "B", reserved: 2 }];
    rankTalksByPopularity(input);
    expect(input[0]?.id).toBe("1");
  });
});
