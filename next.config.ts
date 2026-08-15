import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Batch generation with adaptive thinking can run long.
    proxyTimeout: 300_000,
  },
};

export default nextConfig;
