import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
      // vite-node resolves externalized deps without next's exports map, so
      // @urql/next's extensionless "next/navigation" import needs a real file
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
    server: {
      deps: {
        // inlined so its "next/navigation" import is resolved through the
        // alias above instead of vite-node's extensionless external resolver
        inline: ["@urql/next"],
      },
    },
  },
});
