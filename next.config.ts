import type { NextConfig } from "next";
import { validateProductionEnvironment } from "./src/lib/env";

validateProductionEnvironment();

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
