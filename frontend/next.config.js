/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ["localhost"],
  },
  experimental: {
    optimizePackageImports: ["xlsx", "jspdf", "bootstrap-icons"],
  },
  async rewrites() {
    return [
      {
        source: "/uploads/:path*",
        destination: "http://192.168.1.6:5000/uploads/:path*",
      },
    ];
  },
};

module.exports = nextConfig;