import { createHandler } from "@team-mirae/whoareyou";
import profile from "../profiles/tsukima.json" with { type: "json" };

const handle = createHandler(profile, { name: "tsukima" });
export { handle as GET, handle as POST, handle as DELETE, handle as OPTIONS };
