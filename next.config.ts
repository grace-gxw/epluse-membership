import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // npm run demo builds with made-up addresses in it, so it has a folder of its own.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Item photos and promo banners are at most 2 MB; the form around them needs a little room.
  experimental: { serverActions: { bodySizeLimit: '2.5mb' } },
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
