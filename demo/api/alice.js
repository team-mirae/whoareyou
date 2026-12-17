import { createHandler } from "@team-mirae/whoareyou";
import profile from "../profiles/alice.json" with { type: "json" };

const handle = createHandler(profile, { name: "alice" });
export { handle as GET, handle as POST, handle as DELETE, handle as OPTIONS };
