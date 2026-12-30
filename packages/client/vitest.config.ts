import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Some play a whole match on a map, which takes seconds on a busy computer.
    testTimeout: 20_000,
  },
});
