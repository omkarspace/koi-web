import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: "/posters/:path*",
        destination:
          "https://raw.githubusercontent.com/omkarspace/koi-web/main/public/posters/:path*",
      },
    ];
  },
  async headers() {
    return [
      {
        // Enable SharedArrayBuffer for fast multi-threaded FFmpeg.wasm while allowing cross-origin posters/embeds
        source: "/(.*)",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
