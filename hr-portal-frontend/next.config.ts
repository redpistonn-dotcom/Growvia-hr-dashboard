import type { NextConfig } from "next";

// Cache Components is off on purpose: every screen is private and loads its data
// in the browser after sign-in, so there is nothing to prerender or cache.
const nextConfig: NextConfig = {
  devIndicators: false,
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
