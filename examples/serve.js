// Minimal self-hosted server: `node examples/serve.js [profile.json] [port]`
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createHandler } from "../src/server.js";

const file = process.argv[2] ?? new URL("./profile.example.json", import.meta.url);
const port = Number(process.argv[3] ?? 3000);
const handle = createHandler(JSON.parse(readFileSync(file, "utf8")));

createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const request = new Request(`http://localhost:${port}${req.url}`, {
    method: req.method,
    headers: req.headers,
    body: ["GET", "HEAD", "OPTIONS"].includes(req.method) ? undefined : Buffer.concat(chunks),
  });
  const response = await handle(request);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(port, () => console.log(`whoareyou on http://localhost:${port}/mcp`));
