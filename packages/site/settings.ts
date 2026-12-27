import type { UserConfig } from "vite";

import { prerender } from "./prerender.ts";
import type { PageChanges } from "./src/discovery/page-changes.ts";

/** How the site is built. Only a release knows since when each page has said what it says. */
export function settings(changes: PageChanges): UserConfig {
  return {
    root: import.meta.dirname,
    plugins: [prerender(changes)],
    appType: "mpa",
    // Pictures of a few blocks are smaller than the names of their files, but there are many on a page.
    build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 1000 },
    server: { port: 5174, strictPort: true },
  };
}
