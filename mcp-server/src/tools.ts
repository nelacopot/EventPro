import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { ApiClient, ApiError } from "./client.js";
import {
  conferenceIdInput,
  createConferenceInput,
  endsAfterStart,
  listConferencesInput,
  loginInput,
  submitTalkInput,
} from "./schemas.js";

export function ok(data: unknown): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

export function fail(error: unknown): CallToolResult {
  const message = error instanceof ApiError || error instanceof Error ? error.message : "Unexpected error.";
  return { content: [{ type: "text", text: `Error: ${message}` }], isError: true };
}

async function run(action: () => Promise<unknown>): Promise<CallToolResult> {
  try {
    return ok(await action());
  } catch (error) {
    return fail(error);
  }
}

const READ = { readOnlyHint: true, openWorldHint: false } as const;
const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: false } as const;

export function registerTools(server: McpServer, api: ApiClient): void {
  server.registerTool(
    "login",
    {
      title: "Log in to EventPro",
      description:
        "Authenticate with e-mail and password and keep the session token in memory for later tool calls. "
        + "Normally not needed: when EVENTPRO_EMAIL and EVENTPRO_PASSWORD are set the server logs in by itself. Use it to switch to another account.",
      inputSchema: loginInput,
      annotations: { ...WRITE, idempotentHint: true },
    },
    ({ email, password }) => run(async () => {
      const result = await api.request<{ user: { id: string; firstName: string; lastName: string; role: string }; token: string }>(
        "POST", "/api/auth/login", { body: { email, password } },
      );
      api.setToken(result.token);
      return { message: "Logged in.", user: result.user };
    }),
  );

  server.registerTool(
    "list_conferences",
    {
      title: "List published conferences",
      description:
        "Read-only. Lists published conferences ordered by start date, optionally filtered by title, "
        + "location and start-date range. Returns id, title, location, capacity, dates, organizer and registration count. No login required.",
      inputSchema: listConferencesInput,
      annotations: READ,
    },
    ({ search, location, from, to }) => run(() =>
      api.request("GET", "/api/conferences", { query: { search, location, from, to } })),
  );

  server.registerTool(
    "get_conference",
    {
      title: "Get conference details",
      description:
        "Read-only. Returns one conference with its accepted talks (speaker, room, time). Drafts of the agent account's own conferences are visible too.",
      inputSchema: conferenceIdInput,
      annotations: READ,
    },
    ({ conferenceId }) => run(() =>
      api.request("GET", `/api/conferences/${encodeURIComponent(conferenceId)}`, { auth: "optional" })),
  );

  server.registerTool(
    "get_conference_statistics",
    {
      title: "Get conference occupancy statistics",
      description:
        "Read-only, requires login as the ORGANIZER who owns the conference. Returns registrations vs capacity, "
        + "reserved seats and waitlist counts, and per-talk occupancy.",
      inputSchema: conferenceIdInput,
      annotations: READ,
    },
    ({ conferenceId }) => run(() =>
      api.request("GET", `/api/statistics/conferences/${encodeURIComponent(conferenceId)}`, { auth: true })),
  );

  server.registerTool(
    "create_conference",
    {
      title: "Create a draft conference",
      description:
        "Write, requires login as an ORGANIZER. Creates a new conference in DRAFT status (not visible to the public until published). "
        + "endsAt must be after startsAt. Returns the created conference.",
      inputSchema: createConferenceInput,
      annotations: WRITE,
    },
    (input) => {
      if (!endsAfterStart(input)) return fail(new Error("endsAt must be after startsAt."));
      return run(() => api.request("POST", "/api/conferences", { auth: true, body: input }));
    },
  );

  server.registerTool(
    "submit_talk_proposal",
    {
      title: "Submit a talk proposal",
      description:
        "Write, requires login as a SPEAKER. Submits a PENDING talk proposal to a published conference; the organizer later accepts or rejects it.",
      inputSchema: submitTalkInput,
      annotations: WRITE,
    },
    (input) => run(() => api.request("POST", "/api/talks", { auth: true, body: input })),
  );

  server.registerTool(
    "register_for_conference",
    {
      title: "Register for a conference",
      description:
        "Write, requires login as an ATTENDEE. Registers the logged-in user for a published conference. "
        + "Fails with 409 if already registered or the conference is full.",
      inputSchema: conferenceIdInput,
      annotations: WRITE,
    },
    ({ conferenceId }) => run(() =>
      api.request("POST", `/api/conferences/${encodeURIComponent(conferenceId)}/register`, { auth: true })),
  );
}
