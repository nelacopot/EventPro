import { describe, expect, it, vi } from "vitest";
import { ApiClient, ApiError, buildUrl, extractErrorMessage } from "../src/client.js";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("buildUrl", () => {
  it("joins base URL and path", () => {
    expect(buildUrl("http://localhost:3001", "/api/conferences")).toBe("http://localhost:3001/api/conferences");
  });

  it("adds only defined, non-empty query parameters", () => {
    expect(buildUrl("http://x", "/a", { search: "ai", location: undefined, from: "" })).toBe("http://x/a?search=ai");
  });

  it("encodes query values", () => {
    expect(buildUrl("http://x", "/a", { search: "a b&c" })).toBe("http://x/a?search=a+b%26c");
  });
});

describe("extractErrorMessage", () => {
  it("returns the message field", () => {
    expect(extractErrorMessage({ message: "Nope" }, "fallback")).toBe("Nope");
  });

  it("appends zod field errors", () => {
    const data = { message: "Invalid", errors: { fieldErrors: { title: ["Too short"] } } };
    expect(extractErrorMessage(data, "fallback")).toBe("Invalid (title: Too short)");
  });

  it("returns the fallback for unknown bodies", () => {
    expect(extractErrorMessage(null, "fallback")).toBe("fallback");
    expect(extractErrorMessage({ message: 5 }, "fallback")).toBe("fallback");
  });
});

describe("ApiClient.request", () => {
  it("sends the bearer token on authenticated requests", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ ok: true }));
    const api = new ApiClient({ baseUrl: "http://x", token: "t0k", fetchImpl });
    await api.request("GET", "/api/statistics/conferences", { auth: true });
    const init = (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer t0k");
  });

  it("does not send the token on public requests", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse([]));
    const api = new ApiClient({ baseUrl: "http://x", token: "t0k", fetchImpl });
    await api.request("GET", "/api/conferences");
    const init = (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("rejects authenticated requests without a token before calling the API", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}));
    const api = new ApiClient({ baseUrl: "http://x", fetchImpl });
    await expect(api.request("GET", "/a", { auth: true })).rejects.toMatchObject({ status: 401 });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("serialises the body as JSON", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: "1" }, 201));
    const api = new ApiClient({ baseUrl: "http://x", token: "t", fetchImpl });
    await api.request("POST", "/a", { auth: true, body: { title: "T" } });
    const init = (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(init.body).toBe('{"title":"T"}');
  });

  it("throws an ApiError with the backend message and status", async () => {
    const api = new ApiClient({ baseUrl: "http://x", fetchImpl: async () => jsonResponse({ message: "Conference is full" }, 409) });
    const error = await api.request("POST", "/a").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ message: "Conference is full", status: 409 });
  });

  it("reports an unreachable backend", async () => {
    const api = new ApiClient({ baseUrl: "http://x", fetchImpl: async () => { throw new TypeError("fetch failed"); } });
    await expect(api.request("GET", "/a")).rejects.toThrow(/Cannot connect/);
  });
});
