import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { LEGEND, SPEC_VERSION, sectionOf, tools } from "./schemas.js";

export { LEGEND, SPEC_VERSION, tools };

export const RESOURCE_URI = "whoareyou://profile";
const noArgs = { type: "object", properties: {}, additionalProperties: false };

/** Build the output of one tool from a profile object. */
export function answer(profile, name) {
  if (name === "get_all") {
    const out = { spec_version: SPEC_VERSION };
    for (const t of Object.keys(tools)) if (t !== "get_all") out[sectionOf(t)] = profile[sectionOf(t)] ?? {};
    return out;
  }
  return { spec_version: SPEC_VERSION, ...(profile[sectionOf(name)] ?? {}) };
}

/** A whoareyou MCP server for one profile. */
export function createServer(profile, { name = "whoareyou", version = SPEC_VERSION } = {}) {
  const server = new Server(
    { name, version },
    {
      capabilities: { tools: {}, resources: {} },
      instructions: `Public profile of ${profile.name?.pen_name ?? "a person"}. Every tool is read-only and takes no arguments; call get_all to get everything at once. ${LEGEND}`,
    },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: Object.entries(tools).map(([name, t]) => ({
      name,
      description: `${t.description} ${LEGEND}`,
      inputSchema: noArgs,
      outputSchema: t.schema,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    })),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (req) => {
    const { name } = req.params;
    if (!tools[name]) return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
    const out = answer(profile, name);
    return { structuredContent: out, content: [{ type: "text", text: JSON.stringify(out) }] };
  });

  server.setRequestHandler(ListResourcesRequestSchema, async () => ({
    resources: [{ uri: RESOURCE_URI, name: "profile", mimeType: "application/json", description: "Same as get_all." }],
  }));

  server.setRequestHandler(ReadResourceRequestSchema, async (req) => {
    if (req.params.uri !== RESOURCE_URI) throw new Error(`Unknown resource: ${req.params.uri}`);
    return { contents: [{ uri: RESOURCE_URI, mimeType: "application/json", text: JSON.stringify(answer(profile, "get_all")) }] };
  });

  return server;
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, Mcp-Protocol-Version",
  "Access-Control-Max-Age": "86400",
};

/**
 * A stateless Streamable HTTP handler: (Request) => Promise<Response>.
 * Works anywhere with Web-standard Request/Response (Vercel, Workers, Deno, Bun, Node 20+).
 */
export function createHandler(profile, options) {
  return async function handle(request) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    const server = createServer(profile, options);
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await server.connect(transport);
    const res = await transport.handleRequest(request);
    const headers = new Headers(res.headers);
    for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  };
}
