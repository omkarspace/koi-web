import type { MetadataRoute } from "next";

const SITE_URL = "https://koi-web-tau.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/guide",
          "/faq",
          "/compare",
          "/about",
          "/privacy",
          "/contact",
          "/llms.txt",
          "/llms-full.txt",
          "/.well-known/",
        ],
        disallow: ["/api/", "/ingest/"],
      },
      {
        userAgent: [
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "Claude-Web",
          "Google-Extended",
          "Applebot-Extended",
          "CCBot",
        ],
        allow: [
          "/",
          "/guide",
          "/faq",
          "/compare",
          "/about",
          "/privacy",
          "/contact",
          "/llms.txt",
          "/llms-full.txt",
          "/.well-known/",
        ],
        disallow: ["/api/", "/ingest/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
