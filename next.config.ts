import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: process.env.GITHUB_PAGES === "true" ? "/BlockLoopGo" : "",
  distDir: process.env.PLAYWRIGHT_PORT ? ".next-playwright" : ".next",
};

export default nextConfig;