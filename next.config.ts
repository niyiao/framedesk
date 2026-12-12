import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // the e2e webServer runs `next dev` alongside a possibly already-running dev
  // server; a separate build dir avoids Next's one-dev-server-per-dir lock
  ...(process.env.FRAMEDESK_TEST_SEED === "1" ? { distDir: ".next-e2e" } : {}),
  images: {
    // thumbnails come from the seeded db (falso randImg → picsum.photos);
    // add an entry here before seeding any other host
    remotePatterns: [{ protocol: "https", hostname: "picsum.photos" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
