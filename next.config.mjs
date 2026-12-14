import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // Optimized variants barely change; a month-long cache spares the
    // optimizer from re-encoding the same screenshots on every visit.
    minimumCacheTTL: 2678400,
  },
  webpack: (config) => {
    config.resolve.alias["@"] = path.join(__dirname, "src");
    return config;
  },
  // The board game was Amdavad Baji before it was Ludo: old links, and
  // room links already shared, still land on the table.
  async redirects() {
    return [{ source: "/arcade/amdavad", destination: "/arcade/ludo", permanent: true }];
  },
};

export default nextConfig;
