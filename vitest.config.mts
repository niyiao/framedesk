import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
      // components import "next/navigation" and the tests vi.mock it; vite's
      // resolver needs the exports-map entry as a real file to key mocks on
      "next/navigation": resolve(
        import.meta.dirname,
        "./node_modules/next/navigation.js",
      ),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/shared/testing/vitest.setup.ts"],
    exclude: ["e2e/**", "node_modules/**"],
  },
});
