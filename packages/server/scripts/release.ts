import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { join } from "node:path";

import { keepFormerFiles } from "@rookmarch/tools/hosting/former-files";

import { run } from "./run.ts";
import { saveArenas, savedArenas } from "./save-arenas.ts";

/**
 * Builds the game and puts it online, together with the files that pages of the last releases still ask for, and with
 * all maps worked out beforehand. With `--dry-run` nothing goes online.
 */
const DIST = join(import.meta.dirname, "../../client/dist");
const ORIGIN = "https://play.rookmarch.party";

// A slow connection takes longer than the quarter of a second that Node waits for each address.
setDefaultAutoSelectFamilyAttemptTimeout(5000);

run("pnpm", ["--filter", "@rookmarch/client", "build"]);
await keepFormerFiles(ORIGIN, DIST);
saveArenas();
run("wrangler", ["deploy", ...savedArenas(), ...process.argv.slice(2)]);
