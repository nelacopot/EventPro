import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ApiClient } from "./client.js";
import { createServer } from "./server.js";

// stdout is the MCP channel: log only to stderr.
const baseUrl = process.env.EVENTPRO_API_URL ?? "http://localhost:3001";
const api = new ApiClient({ baseUrl, token: process.env.EVENTPRO_TOKEN });

await createServer(api).connect(new StdioServerTransport());
console.error(`EventPro MCP server running (API: ${baseUrl}).`);
