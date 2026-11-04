/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ["localhost"],
  },
  experimental: {
    optimizePackageImports: ["xlsx", "jspdf", "bootstrap-icons"],
  },
};

module.exports = nextConfig;
