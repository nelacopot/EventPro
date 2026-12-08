/** Pure filtering helpers for the conference list and conference program (US-08). */

export function localDayKey(value: string): string {
  const date = new Date(value);

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export interface ConferenceFilters {
  search: string;
  location: string;
  date: string;
  showPast: boolean;
}

interface FilterableConference {
  title: string;
  location: string;
  startsAt: string;
  endsAt: string;
}

export function filterConferences<T extends FilterableConference>(
  items: T[],
  filters: ConferenceFilters,
  now: number = Date.now()
): T[] {
  const query = filters.search.trim().toLowerCase();

  return items.filter((item) => {
    if (query && !item.title.toLowerCase().includes(query)) return false;
    if (filters.location && item.location !== filters.location) return false;

    if (filters.date) {
      const first = localDayKey(item.startsAt);
      const last = localDayKey(item.endsAt);
      return first <= filters.date && filters.date <= last;
    }

    return filters.showPast || new Date(item.endsAt).getTime() >= now;
  });
}

export function hasActiveConferenceFilters(
  filters: Pick<ConferenceFilters, "search" | "location" | "date">
): boolean {
  return Boolean(filters.search.trim() || filters.location || filters.date);
}

export interface ProgramFilters {
  day: string;
  speakerId: string;
}

interface FilterableTalk {
  startsAt: string | null;
  endsAt: string | null;
  speaker: { id: string; firstName: string; lastName: string };
}

function isScheduled<T extends FilterableTalk>(talk: T): boolean {
  return talk.startsAt !== null && talk.endsAt !== null;
}

export function filterProgramTalks<T extends FilterableTalk>(
  talks: T[],
  filters: ProgramFilters
): T[] {
  return talks.filter(
    (talk) =>
      isScheduled(talk) &&
      (!filters.day || localDayKey(talk.startsAt!) === filters.day) &&
      (!filters.speakerId || talk.speaker.id === filters.speakerId)
  );
}

export function programDayOptions<T extends FilterableTalk>(talks: T[]): string[] {
  return [
    ...new Set(talks.filter(isScheduled).map((talk) => localDayKey(talk.startsAt!))),
  ].sort();
}

export function programSpeakerOptions<T extends FilterableTalk>(
  talks: T[]
): { id: string; name: string }[] {
  const speakers = new Map<string, string>();

  for (const talk of talks.filter(isScheduled)) {
    speakers.set(
      talk.speaker.id,
      `${talk.speaker.firstName} ${talk.speaker.lastName}`.trim()
    );
  }

  return [...speakers.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function hasActiveProgramFilters(filters: ProgramFilters): boolean {
  return Boolean(filters.day || filters.speakerId);
}
