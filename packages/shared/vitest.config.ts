import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Some drive for minutes through a map. This is only for a test that hangs, not for a slow computer.
    testTimeout: 60_000,
  },
});
