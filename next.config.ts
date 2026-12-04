import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle, required for the slim Docker runtime image.
  output: "standalone",
  // Library uploads go through a server action; the default limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "25mb" } },
};

export default nextConfig;
