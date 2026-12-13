/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // In development the SPA calls /api on its own origin and Vite forwards
    // it to the backend, so no CORS setup is needed to get started.
    proxy: {
      "/api": process.env.VITE_PROXY_TARGET ?? "http://localhost:4000",
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    // Fixed zone and currency so date and price formatting is the same everywhere.
    env: { TZ: "UTC", VITE_CURRENCY: "INR" },
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/main.tsx", "src/test/**", "src/**/*.test.{ts,tsx}"],
      reporter: ["text", "html"],
    },
  },
});
