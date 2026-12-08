import { z } from "zod";

/** Input shapes for the MCP tools (mirror the backend's own zod validation). */
export const loginInput = {
  email: z.string().trim().toLowerCase().pipe(z.email()).describe("Account e-mail address."),
  password: z.string().min(1).max(128).describe("Account password. Used once to obtain a session token and never stored."),
};

export const listConferencesInput = {
  search: z.string().trim().max(150).optional().describe("Case-insensitive substring of the conference title."),
  location: z.string().trim().max(200).optional().describe("Case-insensitive substring of the location."),
  from: z.iso.datetime({ offset: true }).optional().describe("Only conferences starting at or after this ISO 8601 date-time."),
  to: z.iso.datetime({ offset: true }).optional().describe("Only conferences starting at or before this ISO 8601 date-time."),
};

export const conferenceIdInput = {
  conferenceId: z.string().uuid().describe("Conference ID (UUID)."),
};

const conferenceFields = {
  title: z.string().trim().min(3).max(150).describe("Conference title, 3-150 characters."),
  description: z.string().trim().max(5000).optional().describe("Optional description, up to 5000 characters."),
  location: z.string().trim().min(2).max(200).describe("Location, 2-200 characters."),
  capacity: z.number().int().min(1).max(100000).describe("Total attendee capacity (1-100000)."),
  startsAt: z.iso.datetime({ offset: true }).describe("Start, ISO 8601 with offset, e.g. 2026-09-01T09:00:00Z."),
  endsAt: z.iso.datetime({ offset: true }).describe("End, ISO 8601 with offset; must be after startsAt."),
};

export const createConferenceInput = conferenceFields;

/** Cross-field rule applied by the tool before calling the API. */
export function endsAfterStart(input: { startsAt: string; endsAt: string }): boolean {
  return new Date(input.endsAt).getTime() > new Date(input.startsAt).getTime();
}

export const submitTalkInput = {
  conferenceId: z.string().uuid().describe("ID of a published conference to submit to."),
  title: z.string().trim().min(3).max(200).describe("Talk title, 3-200 characters."),
  description: z.string().trim().min(20).max(5000).describe("Talk abstract, 20-5000 characters."),
};
