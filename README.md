# whoareyou

A tiny, public [MCP](https://modelcontextprotocol.io) contract that lets an AI
agent ask a person's website "who are you?" — names and pronunciation,
pronouns, occupation, contacts, languages, time zone, photo and links.

- The contract: [`SPEC.md`](SPEC.md)
- JSON Schemas for every tool: [`schemas/`](schemas)
- A reference server in plain JavaScript: [`src/server.js`](src/server.js)

Live example: `https://sennai.dev/mcp`

## Use it with an agent

```sh
claude mcp add --transport http sennai https://sennai.dev/mcp
```

Any MCP client with Streamable HTTP support works the same way.

## Host your own

1. Write a `profile.json` like [`examples/profile.example.json`](examples/profile.example.json).
2. Serve it:

   ```sh
   npm install github:team-mirae/whoareyou
   ```

   ```js
   import { createHandler } from "whoareyou";
   import profile from "./profile.json" with { type: "json" };

   // (Request) => Promise<Response>, e.g. a Vercel Function at api/mcp.js
   const handle = createHandler(profile);
   export { handle as GET, handle as POST, handle as DELETE, handle as OPTIONS };
   ```

   Or try it locally: `npm run example` and open `http://localhost:3000/mcp`.

3. Check it: `npm run conformance -- https://your.site/mcp`

## Develop

Schemas are generated from [`src/schemas.js`](src/schemas.js): edit that, then
run `npm run schemas`.

## License

[CC0 1.0](LICENSE). No rights reserved.
