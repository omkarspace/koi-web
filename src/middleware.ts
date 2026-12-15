import { NextRequest, NextResponse } from "next/server";

const SITE_URL = "https://koi-web-tau.vercel.app";

const KNOWN_MARKDOWN_PAGES: Record<string, string> = {
  "/": `# Koi Web — Free Open-Source Browser Video & Audio Downloader

> Save any video or audio. Keep it still.
> Canonical URL: ${SITE_URL}/
> License: MIT · Zero ads · Zero login · Local FFmpeg.wasm

Koi Web is a free, open-source browser media downloader and local FFmpeg.wasm toolkit. Paste a link from YouTube, X (Twitter), Reddit, Bluesky, or any direct media URL — or drag a local video/audio file onto the page — to export clean clips, Discord <10MB videos, 5-second palette GIFs, lossless FLAC/OPUS audio, and EXIF-stripped files 100% inside your browser.

## When to Use Koi Web
- Compressing any video under 10MB for Discord without uploading it to a third-party server.
- Converting clips to crisp 5-second GIFs, lossless FLAC, or compact OPUS locally via WebAssembly.
- Stripping EXIF, GPS, and encoder metadata (\`-map_metadata -1\`) before sharing media.
- Resolving Reddit, Bluesky, X, direct media links, or YouTube captions/transcripts without ads or logins.
- Deep-linking directly with a URL: \`${SITE_URL}/?url=<encoded-media-url>\`

## Documentation & Trust Pages
- [User Guide](${SITE_URL}/guide)
- [FAQ](${SITE_URL}/faq)
- [Compare vs Cobalt, Seal & YTDLnis](${SITE_URL}/compare)
- [About](${SITE_URL}/about)
- [Privacy Policy](${SITE_URL}/privacy)
- [Contact](${SITE_URL}/contact)
- [llms.txt](${SITE_URL}/llms.txt)
- [llms-full.txt](${SITE_URL}/llms-full.txt)
`,
  "/guide": `# Koi Web User Guide

> Canonical URL: ${SITE_URL}/guide

## Steps
1. Paste a link from Reddit, Bluesky, X, YouTube, or a direct MP4/WebM/MP3 URL into ${SITE_URL}/ (or drag a local video/audio file onto the page).
2. Choose an export stop on the Catch Deck: Discord <10MB, 5s GIF, 1080p MP4, Lossless FLAC, or OPUS.
3. Toggle Clean EXIF to strip metadata via \`-map_metadata -1\`.
4. Click Catch to transcode 100% locally in your browser with \`@ffmpeg/ffmpeg\` WebAssembly and save directly to disk + local IndexedDB archive.

## Optional 4K / 1,000+ Sites
- Deploy the included MIT Docker \`engine/\` container (Render, Hugging Face Spaces, Koyeb, or local Docker) and set its URL in Settings.
- Or install the free native Koi Android APK (v4.1.0) at https://github.com/omkarspace/koi/releases/latest for 100% on-device yt-dlp + FFmpeg.
`,
  "/faq": `# Koi Web FAQ

> Canonical URL: ${SITE_URL}/faq

- **Is Koi free and open source?** Yes — MIT-licensed, zero ads, zero paywalls, zero accounts.
- **Are files uploaded when compressing?** No. FFmpeg.wasm runs 100% inside your browser tab; local files never leave your device.
- **How does Discord <10MB work?** Koi calculates the target video bitrate from clip duration and encodes locally to fit under Discord's 10MB upload limit.
- **Does Koi strip EXIF metadata?** Yes, Clean EXIF runs \`-map_metadata -1\` locally before saving.
- **More details:** See ${SITE_URL}/llms-full.txt
`,
  "/compare": `# Koi vs Cobalt, Seal, YTDLnis & Online Downloaders

> Canonical URL: ${SITE_URL}/compare

| Capability | Koi Web | Koi Android | Cobalt | Seal / YTDLnis | Ad-heavy sites |
| --- | --- | --- | --- | --- | --- |
| Open source & zero ads | Yes (MIT) | Yes (MIT) | Yes | Yes (GPL) | No |
| In-browser FFmpeg.wasm | Yes (zero upload) | Native on-device | Server-side | Native on-device | Server upload |
| One-click Discord <10MB | Built-in | Built-in | No | Manual | Separate tool |
| 5s Palette GIF & Clean EXIF | Built-in | Built-in | Metadata option | Manual flags | Watermarked |
| Offline Archive & Spoken Transcripts | IndexedDB + Still Cinema | On-device Vault | No | Basic history | No |
| 1,000+ yt-dlp sites (4K) | Optional Docker engine | Built-in on-device | Supported list | Built-in on-device | Limited |
`,
  "/about": `# About Koi

> Canonical URL: ${SITE_URL}/about

Koi is an independent, MIT-licensed open-source media utility suite created by Omkar Kamble (omkarspace). It consists of Koi Web (Next.js + client-side FFmpeg.wasm) and Koi Android (native Kotlin + Jetpack Compose with embedded yt-dlp and FFmpeg). Koi was built to give people a calm, ad-free, privacy-respecting way to save clips, compress videos under 10MB for Discord, strip metadata, and search spoken transcripts locally.

- Web source: https://github.com/omkarspace/koi-web
- Android source: https://github.com/omkarspace/koi
- Contact: ${SITE_URL}/contact
`,
  "/privacy": `# Koi Web Privacy Policy

> Canonical URL: ${SITE_URL}/privacy

- **Zero file uploads:** Video compression, Discord <10MB encoding, GIF creation, FLAC/OPUS extraction, and EXIF stripping run 100% inside your browser using FFmpeg.wasm.
- **Local storage only:** Saved clips and transcripts are stored in your browser's IndexedDB and can be cleared anytime in Settings.
- **Zero ads, zero login, zero tracking cookies:** Koi requires no account and sets no tracking cookies.
- **Optional cookieless telemetry:** Anonymous page and export-format counts use PostHog with \`persistence: "memory"\`, \`autocapture: false\`, and \`disable_session_recording: true\`. URLs, titles, and filenames are never logged, and telemetry can be toggled off anytime in Settings.
`,
  "/contact": `# Contact Koi

> Canonical URL: ${SITE_URL}/contact

- **Email:** omkarspace@gmail.com
- **Bug reports & feature requests (Web):** https://github.com/omkarspace/koi-web/issues
- **Bug reports & releases (Android):** https://github.com/omkarspace/koi/issues
- **Security disclosures:** See SECURITY.md in https://github.com/omkarspace/koi or email omkarspace@gmail.com.
`,
};

function wantsMarkdown(req: NextRequest): boolean {
  const accept = (req.headers.get("accept") || "").toLowerCase();
  if (!accept.includes("text/markdown")) return false;
  if (!accept.includes("text/html")) return true;
  // Compare quality values or ordering if both are present
  const mdIdx = accept.indexOf("text/markdown");
  const htmlIdx = accept.indexOf("text/html");
  return mdIdx < htmlIdx;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Never intercept Next internals, API routes, PostHog ingest proxy, or static assets with extensions
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/ingest") ||
    pathname.startsWith("/posters/") ||
    pathname.startsWith("/.well-known/") ||
    pathname === "/opengraph-image" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    /\.[a-z0-9]+$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : "/";

  if (wantsMarkdown(req)) {
    const md = KNOWN_MARKDOWN_PAGES[normalized];
    if (md) {
      return new NextResponse(md, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          Vary: "Accept",
          "Cache-Control": "public, max-age=300",
        },
      });
    }

    const notFoundMd = `# 404 — Page Not Found

The requested path \`${pathname}\` does not exist on Koi Web (${SITE_URL}).

## Helpful Links
- [Koi Web Home](${SITE_URL}/)
- [LLM Documentation (llms.txt)](${SITE_URL}/llms.txt)
- [Full Reference (llms-full.txt)](${SITE_URL}/llms-full.txt)
- [XML Sitemap](${SITE_URL}/sitemap.xml)
- [User Guide](${SITE_URL}/guide)
- [FAQ](${SITE_URL}/faq)
`;
    return new NextResponse(notFoundMd, {
      status: 404,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        Vary: "Accept",
      },
    });
  }

  // Normal HTML request: ensure Vary includes Accept for proper CDN negotiation
  const res = NextResponse.next();
  const existingVary = res.headers.get("Vary");
  if (!existingVary) {
    res.headers.set("Vary", "Accept");
  } else if (!existingVary.toLowerCase().includes("accept")) {
    res.headers.set("Vary", `${existingVary}, Accept`);
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.svg|manifest\\.webmanifest).*)"],
};
