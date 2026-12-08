import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ApiClient } from "./client.js";
import { createServer } from "./server.js";

// stdout is the MCP channel: log only to stderr.
const baseUrl = process.env.EVENTPRO_API_URL ?? "http://localhost:3001";
const email = process.env.EVENTPRO_EMAIL;
const password = process.env.EVENTPRO_PASSWORD;
const api = new ApiClient({
  baseUrl,
  token: process.env.EVENTPRO_TOKEN,
  credentials: email && password ? { email, password } : undefined,
});

await createServer(api).connect(new StdioServerTransport());
console.error(`EventPro MCP server running (API: ${baseUrl}, agent account: ${email ? "configured" : "not configured"}).`);
