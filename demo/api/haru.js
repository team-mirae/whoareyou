import { createHandler } from "@team-mirae/whoareyou";
import profile from "../profiles/haru.json" with { type: "json" };

const handle = createHandler(profile, { name: "haru" });
export { handle as GET, handle as POST, handle as DELETE, handle as OPTIONS };
