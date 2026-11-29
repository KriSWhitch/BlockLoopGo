import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  distDir: process.env.PLAYWRIGHT_PORT ? ".next-playwright" : ".next",
};

export default nextConfig;