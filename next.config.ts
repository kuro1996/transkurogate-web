import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export for free GitHub Pages hosting (no server).
  // Served at https://kuro1996.github.io/attestgate-web/ so the basePath
  // must match the repo name.
  output: "export",
  basePath: "/attestgate-web",
};

export default nextConfig;
