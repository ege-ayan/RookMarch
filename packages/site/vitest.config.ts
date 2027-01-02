import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    coverage: {
      provider: "istanbul",
      include: ["src/**/*.ts"],
      reporter: ["text-summary", "html"],
      // What runs in the browser of a visitor has no tests of its own.
      thresholds: { statements: 78, branches: 64, functions: 89, lines: 77 },
    },
  },
});
