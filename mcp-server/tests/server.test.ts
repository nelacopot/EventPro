import { describe, expect, it, vi } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ApiClient } from "../src/client.js";
import { createServer } from "../src/server.js";

const CONFERENCE_ID = "7b1f5e0c-3f3a-4a55-9d2a-0e8a1b2c3d4e";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

async function connect(fetchImpl: typeof fetch, token?: string) {
  const api = new ApiClient({ baseUrl: "http://api.test", token, fetchImpl });
  const server = createServer(api);
  const client = new Client({ name: "test", version: "1.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}

function text(result: Awaited<ReturnType<Client["callTool"]>>): string {
  const content = result.content as { type: string; text: string }[];
  return content[0]?.text ?? "";
}

describe("MCP server", () => {
  it("exposes at least three tools including reads and writes", async () => {
    const client = await connect(vi.fn());
    const { tools } = await client.listTools();
    const names = tools.map(tool => tool.name);
    expect(names).toEqual(expect.arrayContaining(["list_conferences", "create_conference", "register_for_conference"]));
    expect(tools.some(tool => tool.annotations?.readOnlyHint === true)).toBe(true);
    expect(tools.some(tool => tool.annotations?.readOnlyHint === false)).toBe(true);
  });

  it("describes every tool and gives it an input schema", async () => {
    const client = await connect(vi.fn());
    const { tools } = await client.listTools();
    for (const tool of tools) {
      expect(tool.description?.length ?? 0).toBeGreaterThan(20);
      expect(tool.inputSchema.type).toBe("object");
    }
  });

  it("serves the data model resource", async () => {
    const client = await connect(vi.fn());
    const { resources } = await client.listResources();
    expect(resources.map(resource => resource.uri)).toContain("eventpro://docs/data-model");
    const result = await client.readResource({ uri: "eventpro://docs/data-model" });
    expect((result.contents[0] as { text: string }).text).toContain("TalkReservation");
  });

  it("list_conferences calls the public API with filters", async () => {
    const fetchImpl = vi.fn(async () => json([{ id: CONFERENCE_ID, title: "AI Summit" }]));
    const client = await connect(fetchImpl as unknown as typeof fetch);
    const result = await client.callTool({ name: "list_conferences", arguments: { search: "ai" } });
    expect(result.isError).toBeFalsy();
    expect(text(result)).toContain("AI Summit");
    expect((fetchImpl.mock.calls[0] as unknown as [string])[0]).toBe("http://api.test/api/conferences?search=ai");
  });

  it("rejects invalid arguments without calling the API", async () => {
    const fetchImpl = vi.fn();
    const client = await connect(fetchImpl as unknown as typeof fetch, "tok");
    const result = await client.callTool({ name: "get_conference", arguments: { conferenceId: "not-a-uuid" } });
    expect(result.isError).toBe(true);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("create_conference rejects an end before the start", async () => {
    const fetchImpl = vi.fn();
    const client = await connect(fetchImpl as unknown as typeof fetch, "tok");
    const result = await client.callTool({
      name: "create_conference",
      arguments: { title: "Conf", location: "Maribor", capacity: 10, startsAt: "2026-09-02T09:00:00Z", endsAt: "2026-09-01T09:00:00Z" },
    });
    expect(result.isError).toBe(true);
    expect(text(result)).toContain("endsAt must be after startsAt");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("create_conference posts with the bearer token", async () => {
    const fetchImpl = vi.fn(async () => json({ id: CONFERENCE_ID, status: "DRAFT" }, 201));
    const client = await connect(fetchImpl as unknown as typeof fetch, "tok");
    const result = await client.callTool({
      name: "create_conference",
      arguments: { title: "Conf", location: "Maribor", capacity: 10, startsAt: "2026-09-01T09:00:00Z", endsAt: "2026-09-02T09:00:00Z" },
    });
    expect(result.isError).toBeFalsy();
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://api.test/api/conferences");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
  });

  it("returns the backend error as a tool error", async () => {
    const fetchImpl = vi.fn(async () => json({ message: "Only attendees can register." }, 403));
    const client = await connect(fetchImpl as unknown as typeof fetch, "tok");
    const result = await client.callTool({ name: "register_for_conference", arguments: { conferenceId: CONFERENCE_ID } });
    expect(result.isError).toBe(true);
    expect(text(result)).toContain("Only attendees can register.");
  });

  it("login stores the token for later authenticated calls", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) =>
      String(url).endsWith("/api/auth/login")
        ? json({ user: { id: "u1", firstName: "A", lastName: "B", role: "ORGANIZER" }, token: "fresh" })
        : json({ id: CONFERENCE_ID }));
    const client = await connect(fetchImpl as unknown as typeof fetch);
    await client.callTool({ name: "login", arguments: { email: "a@b.si", password: "secret123" } });
    await client.callTool({ name: "get_conference_statistics", arguments: { conferenceId: CONFERENCE_ID } });
    const init = (fetchImpl.mock.calls[1] as unknown as [string, RequestInit])[1];
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer fresh");
  });

  it("does not echo the password in the login result", async () => {
    const fetchImpl = vi.fn(async () => json({ user: { id: "u1", firstName: "A", lastName: "B", role: "ATTENDEE" }, token: "fresh" }));
    const client = await connect(fetchImpl as unknown as typeof fetch);
    const result = await client.callTool({ name: "login", arguments: { email: "a@b.si", password: "secret123" } });
    expect(text(result)).not.toContain("secret123");
    expect(text(result)).not.toContain("fresh");
  });
});
