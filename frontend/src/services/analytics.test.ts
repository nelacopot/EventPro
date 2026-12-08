import { describe, expect, it } from "vitest";
import { defaultRange, scaleBars, shortDayLabel, totalCount } from "./analytics";

describe("defaultRange", () => {
  it("returns the last 30 days ending today", () => {
    expect(defaultRange(new Date("2026-03-15T12:00:00Z"))).toEqual({ from: "2026-02-14", to: "2026-03-15" });
  });
});

describe("scaleBars", () => {
  it("scales the largest value to the maximum height", () => {
    expect(scaleBars([2, 4], 100)).toEqual([50, 100]);
  });

  it("returns zeros when all values are zero", () => {
    expect(scaleBars([0, 0], 100)).toEqual([0, 0]);
  });

  it("returns an empty list for no values", () => {
    expect(scaleBars([], 100)).toEqual([]);
  });

  it("keeps a visible bar for small non-zero values", () => {
    expect(scaleBars([1, 1000], 100)[0]).toBe(1);
  });
});

describe("shortDayLabel", () => {
  it("formats a day without leading zeros", () => {
    expect(shortDayLabel("2026-03-05")).toBe("5.3.");
  });

  it("returns the input when it is not a day", () => {
    expect(shortDayLabel("bad")).toBe("bad");
  });
});

describe("totalCount", () => {
  it("sums the counts", () => {
    expect(totalCount([{ count: 2 }, { count: 3 }])).toBe(5);
  });

  it("returns 0 for no rows", () => {
    expect(totalCount([])).toBe(0);
  });
});
