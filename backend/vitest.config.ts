import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // Process entry points: they only wire real infrastructure together.
      exclude: ["src/server.ts", "src/db/seed.ts"],
      reporter: ["text", "html"],
    },
  },
});
