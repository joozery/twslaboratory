import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // the badge would cover the phone tab bar; errors still show
  devIndicators: false,
  // lets phones on the same Wi-Fi open the dev server (development only)
  allowedDevOrigins: ["192.168.*.*"],
  experimental: {
    // project lives on an external drive: the dev FS cache causes a recompile/reload loop
    turbopackFileSystemCacheForDev: false,
  },
};

export default nextConfig;
