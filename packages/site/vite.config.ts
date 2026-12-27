import { defineConfig } from "vite";

import { prerender } from "./prerender.ts";

export default defineConfig({
  plugins: [prerender()],
  appType: "mpa",
  // Pictures of a few blocks are smaller than the names of their files, but there are many on a page.
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 1000 },
  server: { port: 5174, strictPort: true },
});
