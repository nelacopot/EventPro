import { describe, expect, it } from "vitest";
import {
  filterConferences,
  filterProgramTalks,
  hasActiveConferenceFilters,
  hasActiveProgramFilters,
  localDayKey,
  programDayOptions,
  programSpeakerOptions,
  type ConferenceFilters,
} from "./filters";

// Local-time constructors keep the tests independent of the machine time zone.
const at = (day: number, hour = 12, month = 5) =>
  new Date(2030, month - 1, day, hour, 0, 0).toISOString();

const none: ConferenceFilters = { search: "", location: "", date: "", showPast: true };

const conferences = [
  { id: "1", title: "React Summit", location: "Ljubljana", startsAt: at(10), endsAt: at(12) },
  { id: "2", title: "Node Days", location: "Maribor", startsAt: at(11), endsAt: at(11, 18) },
  { id: "3", title: "Reactive Systems", location: "Ljubljana", startsAt: at(20), endsAt: at(21) },
];

const ids = (items: { id: string }[]) => items.map((item) => item.id);

describe("localDayKey", () => {
  it("formats a date as a zero-padded local YYYY-MM-DD key", () => {
    expect(localDayKey(at(3, 12, 1))).toBe("2030-01-03");
  });
});

describe("filterConferences – title search", () => {
  it("matches a substring of the title", () => {
    expect(ids(filterConferences(conferences, { ...none, search: "react" }))).toEqual(["1", "3"]);
  });

  it("ignores letter case", () => {
    expect(ids(filterConferences(conferences, { ...none, search: "NODE" }))).toEqual(["2"]);
  });

  it("trims whitespace around the query", () => {
    expect(ids(filterConferences(conferences, { ...none, search: "  node  " }))).toEqual(["2"]);
  });

  it("does not filter on an empty query", () => {
    expect(filterConferences(conferences, none)).toHaveLength(3);
  });

  it("searches only the title, not the location", () => {
    expect(filterConferences(conferences, { ...none, search: "maribor" })).toEqual([]);
  });
});

describe("filterConferences – location", () => {
  it("returns only conferences at the selected location", () => {
    expect(ids(filterConferences(conferences, { ...none, location: "Ljubljana" }))).toEqual(["1", "3"]);
  });

  it("returns nothing for a location without conferences", () => {
    expect(filterConferences(conferences, { ...none, location: "Celje" })).toEqual([]);
  });
});

describe("filterConferences – date", () => {
  it("includes the first and last day of a multi-day conference", () => {
    expect(ids(filterConferences(conferences, { ...none, date: "2030-05-10" }))).toEqual(["1"]);
    expect(ids(filterConferences(conferences, { ...none, date: "2030-05-12" }))).toEqual(["1"]);
  });

  it("includes a day between the start and the end", () => {
    expect(ids(filterConferences(conferences, { ...none, date: "2030-05-11" }))).toEqual(["1", "2"]);
  });

  it("excludes days outside the conference", () => {
    expect(filterConferences(conferences, { ...none, date: "2030-05-13" })).toEqual([]);
    expect(filterConferences(conferences, { ...none, date: "2030-05-09" })).toEqual([]);
  });

  it("shows past conferences when a date is selected even if showPast is off", () => {
    const now = new Date(2031, 0, 1).getTime();
    const result = filterConferences(conferences, { ...none, date: "2030-05-10", showPast: false }, now);
    expect(ids(result)).toEqual(["1"]);
  });
});

describe("filterConferences – combined filters", () => {
  it("applies title, location and date together", () => {
    const filters = { ...none, search: "react", location: "Ljubljana", date: "2030-05-20" };
    expect(ids(filterConferences(conferences, filters))).toEqual(["3"]);
  });

  it("returns nothing when one of the filters does not match", () => {
    const filters = { ...none, search: "react", location: "Maribor" };
    expect(filterConferences(conferences, filters)).toEqual([]);
  });
});

describe("filterConferences – past conferences", () => {
  const now = new Date(2030, 4, 15).getTime();

  it("hides conferences that already ended when showPast is off", () => {
    expect(ids(filterConferences(conferences, { ...none, showPast: false }, now))).toEqual(["3"]);
  });

  it("keeps past conferences when showPast is on", () => {
    expect(filterConferences(conferences, { ...none, showPast: true }, now)).toHaveLength(3);
  });
});

describe("hasActiveConferenceFilters", () => {
  it("is false without search, location and date", () => {
    expect(hasActiveConferenceFilters({ search: "  ", location: "", date: "" })).toBe(false);
  });

  it.each([
    { search: "a", location: "", date: "" },
    { search: "", location: "Ljubljana", date: "" },
    { search: "", location: "", date: "2030-05-10" },
  ])("is true when a filter is set: %o", (filters) => {
    expect(hasActiveConferenceFilters(filters)).toBe(true);
  });
});

const speaker = (id: string, firstName: string, lastName: string) => ({ id, firstName, lastName });
const ana = speaker("a", "Ana", "Novak");
const bor = speaker("b", "Bor", "Kos");

const talks = [
  { id: "t1", startsAt: at(10, 9), endsAt: at(10, 10), speaker: bor },
  { id: "t2", startsAt: at(10, 11), endsAt: at(10, 12), speaker: ana },
  { id: "t3", startsAt: at(11, 9), endsAt: at(11, 10), speaker: ana },
  { id: "t4", startsAt: null, endsAt: null, speaker: speaker("c", "Cene", "Zupan") },
];

describe("filterProgramTalks", () => {
  it("filters by day", () => {
    expect(ids(filterProgramTalks(talks, { day: "2030-05-10", speakerId: "" }))).toEqual(["t1", "t2"]);
  });

  it("filters by speaker", () => {
    expect(ids(filterProgramTalks(talks, { day: "", speakerId: "a" }))).toEqual(["t2", "t3"]);
  });

  it("applies day and speaker together", () => {
    expect(ids(filterProgramTalks(talks, { day: "2030-05-11", speakerId: "a" }))).toEqual(["t3"]);
    expect(filterProgramTalks(talks, { day: "2030-05-11", speakerId: "b" })).toEqual([]);
  });

  it("drops unscheduled talks even without filters", () => {
    expect(ids(filterProgramTalks(talks, { day: "", speakerId: "" }))).toEqual(["t1", "t2", "t3"]);
  });
});

describe("program filter options", () => {
  it("lists each scheduled day once, in order", () => {
    expect(programDayOptions(talks)).toEqual(["2030-05-10", "2030-05-11"]);
  });

  it("lists each scheduled speaker once, sorted by name, ignoring unscheduled talks", () => {
    expect(programSpeakerOptions(talks)).toEqual([
      { id: "a", name: "Ana Novak" },
      { id: "b", name: "Bor Kos" },
    ]);
  });
});

describe("hasActiveProgramFilters", () => {
  it("detects whether a day or speaker is selected", () => {
    expect(hasActiveProgramFilters({ day: "", speakerId: "" })).toBe(false);
    expect(hasActiveProgramFilters({ day: "2030-05-10", speakerId: "" })).toBe(true);
    expect(hasActiveProgramFilters({ day: "", speakerId: "a" })).toBe(true);
  });
});
