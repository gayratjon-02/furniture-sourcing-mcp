import type { NextConfig } from "next";

const config: NextConfig = {
  async rewrites() {
    return [
      { source: "/.well-known/oauth-authorization-server", destination: "/oauth/metadata" },
      { source: "/.well-known/oauth-protected-resource", destination: "/oauth/resource" },
      { source: "/.well-known/oauth-protected-resource/:path*", destination: "/oauth/resource" },
    ];
  },
};

export default config;
