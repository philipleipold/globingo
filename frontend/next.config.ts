import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // The Docker image runs .next/standalone/server.js without node_modules.
  output: "standalone",
};

export default nextConfig;
