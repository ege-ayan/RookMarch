import { run } from "./run.ts";
import { saveArenas } from "./save-arenas.ts";

/** Builds the game with all maps worked out beforehand, as a release does. */
run("pnpm", ["--filter", "@rookmarch/client", "build"]);
saveArenas();
