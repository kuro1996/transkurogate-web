import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export for free GitHub Pages hosting (no server).
  // Served at https://kuro1996.github.io/transkurogate-web/ so the basePath
  // must match the repo name.
  output: "export",
  basePath: "/transkurogate-web",
};

export default nextConfig;
