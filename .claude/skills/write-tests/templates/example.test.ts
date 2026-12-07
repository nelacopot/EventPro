// Predloga za backend test: backend/tests/<modul>.test.ts
// (za frontend: uvoz brez "../src/lib" in brez končnice .js)
import { describe, expect, it } from "vitest";
import { hasTimeOverlap } from "../src/lib/<modul>.js";

describe("hasTimeOverlap", () => {
  const at = (time: string) => new Date(`2026-05-10T${time}:00Z`);

  it("returns true when two slots overlap", () => {
    expect(hasTimeOverlap(at("09:00"), at("10:00"), at("09:30"), at("10:30"))).toBe(true);
  });

  it("returns false when one slot ends exactly when the other starts", () => {
    expect(hasTimeOverlap(at("09:00"), at("10:00"), at("10:00"), at("11:00"))).toBe(false);
  });

  it("returns false for an invalid date", () => {
    expect(hasTimeOverlap(new Date("invalid"), at("10:00"), at("09:00"), at("11:00"))).toBe(false);
  });
});
