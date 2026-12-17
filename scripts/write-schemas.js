import { writeFileSync } from "node:fs";
import { tools, withMeta } from "../src/schemas.js";
for (const [name, t] of Object.entries(tools)) {
  writeFileSync(new URL(`../schemas/${name}.json`, import.meta.url), JSON.stringify(withMeta(name, t.schema), null, 2) + "\n");
}
