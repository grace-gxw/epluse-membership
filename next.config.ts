import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
