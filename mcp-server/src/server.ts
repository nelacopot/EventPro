import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ApiClient } from "./client.js";
import {
  API_REFERENCE_MARKDOWN,
  API_REFERENCE_URI,
  DATA_MODEL_MARKDOWN,
  DATA_MODEL_URI,
} from "./resources.js";
import { registerTools } from "./tools.js";

export function createServer(api: ApiClient): McpServer {
  const server = new McpServer({ name: "eventpro", version: "1.0.0" });

  server.registerResource(
    "data-model",
    DATA_MODEL_URI,
    {
      title: "EventPro data model",
      description: "Entities, relationships and business rules of EventPro. Read before creating or interpreting data.",
      mimeType: "text/markdown",
    },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: DATA_MODEL_MARKDOWN }] }),
  );

  server.registerResource(
    "api-reference",
    API_REFERENCE_URI,
    {
      title: "EventPro API reference for the MCP tools",
      description: "Which REST endpoint and user role each tool uses, and the error codes.",
      mimeType: "text/markdown",
    },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: API_REFERENCE_MARKDOWN }] }),
  );

  registerTools(server, api);
  return server;
}
