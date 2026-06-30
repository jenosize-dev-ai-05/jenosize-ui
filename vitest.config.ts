// Separate from vite.config.ts ON PURPOSE: vite.config.ts sets root:"playground",
// which Vitest would otherwise inherit and break src/ test resolution.
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
    globals: false,
  },
});
