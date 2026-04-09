import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    experimental: {
          serverActions: { allowedOrigins: ["localhost:3000"] },
    },
    images: { remotePatterns: [] },
    eslint: {
          // ESLint runs separately via `npm run lint`; don't block production builds
      ignoreDuringBuilds: true,
    },
    typescript: {
          ignoreBuildErrors: true,
    },
};

export default nextConfig;
