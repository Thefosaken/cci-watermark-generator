import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    // Streaming centres are told to visit /RBC; routes are case-sensitive.
    return [{ source: "/RBC", destination: "/rbc" }];
  },
};

export default nextConfig;
