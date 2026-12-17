// Usage: node conformance/check.js https://example.com/mcp
import { readFileSync, readdirSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const url = process.argv[2];
if (!url) { console.error("usage: node conformance/check.js <mcp url>"); process.exit(2); }

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const dir = new URL("../schemas/", import.meta.url);
const schemas = Object.fromEntries(
  readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(new URL(f, dir)))]),
);

const client = new Client({ name: "whoareyou-conformance", version: "0.3.0" });
await client.connect(new StreamableHTTPClientTransport(new URL(url)));

let failed = 0;
const listed = new Set((await client.listTools()).tools.map((t) => t.name));
for (const [name, schema] of Object.entries(schemas)) {
  if (!listed.has(name)) { console.log(`FAIL ${name}: not listed`); failed++; continue; }
  let res;
  try {
    res = await client.callTool({ name, arguments: {} });
  } catch (e) {
    console.log(`FAIL ${name}: ${e.message}`);
    failed++;
    continue;
  }
  const validate = ajv.compile(schema);
  if (res.isError || !validate(res.structuredContent)) {
    console.log(`FAIL ${name}:`, res.isError ? res.content : ajv.errorsText(validate.errors));
    failed++;
  } else console.log(`ok   ${name}`);
}
await client.close();
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
