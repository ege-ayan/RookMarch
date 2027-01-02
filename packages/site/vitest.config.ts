import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    coverage: {
      provider: "istanbul",
      include: ["src/**/*.ts"],
      // This runs in the browser of a visitor and only moves what is on the page.
      exclude: ["src/browser/**"],
      reporter: ["text-summary", "html"],
      thresholds: { statements: 95, branches: 80, functions: 95, lines: 95 },
    },
  },
});
