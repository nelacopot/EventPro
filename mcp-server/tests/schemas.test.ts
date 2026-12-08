import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createConferenceInput, endsAfterStart, listConferencesInput, loginInput, submitTalkInput } from "../src/schemas.js";

const valid = {
  title: "EventConf",
  location: "Maribor",
  capacity: 100,
  startsAt: "2026-09-01T09:00:00Z",
  endsAt: "2026-09-02T17:00:00Z",
};

describe("createConferenceInput", () => {
  const schema = z.object(createConferenceInput);

  it("accepts a valid conference", () => {
    expect(schema.safeParse(valid).success).toBe(true);
  });

  it("rejects a too short title", () => {
    expect(schema.safeParse({ ...valid, title: "ab" }).success).toBe(false);
  });

  it("rejects a non-integer capacity", () => {
    expect(schema.safeParse({ ...valid, capacity: 10.5 }).success).toBe(false);
  });

  it("rejects zero capacity", () => {
    expect(schema.safeParse({ ...valid, capacity: 0 }).success).toBe(false);
  });

  it("rejects a date without an offset", () => {
    expect(schema.safeParse({ ...valid, startsAt: "2026-09-01T09:00:00" }).success).toBe(false);
  });
});

describe("endsAfterStart", () => {
  it("accepts an end after the start", () => {
    expect(endsAfterStart(valid)).toBe(true);
  });

  it("rejects an equal end", () => {
    expect(endsAfterStart({ startsAt: valid.startsAt, endsAt: valid.startsAt })).toBe(false);
  });

  it("rejects an end before the start", () => {
    expect(endsAfterStart({ startsAt: valid.endsAt, endsAt: valid.startsAt })).toBe(false);
  });
});

describe("submitTalkInput", () => {
  const schema = z.object(submitTalkInput);
  const talk = { conferenceId: "7b1f5e0c-3f3a-4a55-9d2a-0e8a1b2c3d4e", title: "Great talk", description: "x".repeat(20) };

  it("accepts a valid proposal", () => {
    expect(schema.safeParse(talk).success).toBe(true);
  });

  it("rejects a non-UUID conference ID", () => {
    expect(schema.safeParse({ ...talk, conferenceId: "123" }).success).toBe(false);
  });

  it("rejects a description shorter than 20 characters", () => {
    expect(schema.safeParse({ ...talk, description: "short" }).success).toBe(false);
  });
});

describe("loginInput", () => {
  const schema = z.object(loginInput);

  it("lowercases and trims the e-mail", () => {
    expect(schema.parse({ email: "  A@B.si ", password: "x" }).email).toBe("a@b.si");
  });

  it("rejects an invalid e-mail", () => {
    expect(schema.safeParse({ email: "nope", password: "x" }).success).toBe(false);
  });
});

describe("listConferencesInput", () => {
  it("allows an empty filter set", () => {
    expect(z.object(listConferencesInput).safeParse({}).success).toBe(true);
  });
});
