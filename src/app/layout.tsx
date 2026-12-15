import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import "./globals.css";

const SITE_URL = "https://koi-web-tau.vercel.app";

const geistSans = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Koi — Free Open-Source Browser Video & Audio Downloader",
    template: "%s · Koi Web",
  },
  description:
    "Free, MIT open-source video & audio downloader and local FFmpeg.wasm toolkit in your browser. Save clean clips, compress videos under 10MB for Discord, make 5s GIFs, extract lossless FLAC & strip EXIF metadata with zero ads and zero login.",
  applicationName: "Koi Web",
  keywords: [
    "open source video downloader",
    "ad-free video downloader",
    "browser ffmpeg wasm",
    "compress video under 10mb for discord",
    "discord 10mb video compressor no upload",
    "cobalt alternative",
    "strip video exif metadata online",
    "extract lossless flac in browser",
    "5 second gif maker ffmpeg",
    "reddit video downloader no ads",
    "bluesky video downloader",
    "youtube transcript search",
    "koi media downloader",
  ],
  authors: [{ name: "Omkar Kamble", url: "https://github.com/omkarspace" }],
  creator: "omkarspace",
  publisher: "Koi",
  category: "Utilities",
  alternates: {
    canonical: "/",
    types: {
      "text/markdown": "/llms.txt",
    },
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Koi Web",
    title: "Koi — Save any video or audio. Keep it still.",
    description:
      "Free, open-source browser media downloader & local FFmpeg.wasm toolkit. Discord <10MB exports, 5s GIFs, lossless FLAC & clean EXIF metadata — zero ads, zero logins.",
    locale: "en_US",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Koi — Open-source browser video & audio downloader and local FFmpeg.wasm toolkit",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Koi — Save any video or audio. Keep it still.",
    description:
      "Free, open-source browser media downloader & local FFmpeg.wasm toolkit — Discord <10MB, 5s GIFs, FLAC & clean metadata. Zero ads, zero login.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#060D0F",
  width: "device-width",
  initialScale: 1,
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Koi Web",
      description:
        "Free, MIT open-source browser video & audio downloader and local FFmpeg.wasm toolkit with zero ads and zero logins.",
      inLanguage: "en-US",
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${SITE_URL}/?url={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Koi",
      url: SITE_URL,
      logo: `${SITE_URL}/favicon.svg`,
      email: "mailto:omkarspace@gmail.com",
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "technical support",
        email: "omkarspace@gmail.com",
        url: `${SITE_URL}/contact`,
        availableLanguage: ["English"],
      },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Pune",
        addressRegion: "MH",
        addressCountry: "IN",
      },
      sameAs: [
        "https://github.com/omkarspace/koi-web",
        "https://github.com/omkarspace/koi",
        "https://omkarspace.github.io/koi/",
      ],
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#app`,
      name: "Koi Web",
      alternateName: ["Koi Media Downloader", "Koi FFmpeg Toolkit"],
      url: SITE_URL,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web, Android",
      softwareVersion: "4.1.0",
      isAccessibleForFree: true,
      license: "https://opensource.org/licenses/MIT",
      description:
        "Open-source browser video & audio downloader and client-side FFmpeg.wasm toolkit. Compress videos under 10MB for Discord, make 5-second GIFs, extract lossless FLAC or OPUS audio, search spoken transcripts, and strip EXIF metadata locally in your browser with zero ads.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "100% client-side FFmpeg.wasm transcoding with zero file uploads",
        "One-click Discord <10MB video compression",
        "Two-pass 5-second high-quality GIF creation",
        "Lossless FLAC and compact OPUS audio extraction",
        "Automatic EXIF and encoder metadata stripping (-map_metadata -1)",
        "Offline IndexedDB Archive Vault with searchable spoken transcripts",
        "Optional self-hosted Docker yt-dlp engine for 1,000+ sites",
        "Native Android companion app with on-device yt-dlp + FFmpeg",
      ],
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "HowTo",
      "@id": `${SITE_URL}/#howto`,
      name: "How to download or compress a video under 10MB for Discord in your browser with Koi",
      description:
        "Save a stream or compress a local video to fit Discord's 10MB limit locally using FFmpeg.wasm with zero uploads and zero ads.",
      totalTime: "PT1M",
      tool: [{ "@type": "HowToTool", name: "Modern web browser with WebAssembly" }],
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Paste a media link or drag a video file",
          text: "Paste a link from Reddit, Bluesky, X, YouTube, or a direct video URL into the Koi search bar — or drag any local MP4, MOV, or MKV file onto the pond.",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "Choose your export preset on the Catch Deck",
          text: "Select Discord <10MB, 5s GIF, 1080p, lossless FLAC, or OPUS audio, and toggle Clean EXIF to strip device and location metadata.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Process locally and save",
          text: "Click Catch to transcode inside your browser via FFmpeg.wasm. The finished file downloads directly to your device and is archived locally in IndexedDB.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "Is Koi Web completely free and open source?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Koi Web and Koi Android are 100% free, MIT-licensed open-source projects with zero ads, zero paywalls, and no account required.",
          },
        },
        {
          "@type": "Question",
          name: "Are my videos uploaded to a server when compressing for Discord or making GIFs?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. All transcoding, Discord <10MB compression, 5-second GIF creation, FLAC extraction, and EXIF metadata stripping run locally inside your browser using FFmpeg.wasm. Your files never leave your device.",
          },
        },
        {
          "@type": "Question",
          name: "Which platforms work out of the box on Koi Web?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Out of the box, Koi Web resolves direct media links (MP4, WebM, MOV, MP3, WAV), Reddit, Bluesky, X/Twitter, YouTube metadata and spoken transcripts, plus any local video or audio file dragged onto the page. Connecting the optional free Docker yt-dlp engine or using Koi Android unlocks 1,000+ sites in up to 4K.",
          },
        },
        {
          "@type": "Question",
          name: "How does Koi strip EXIF and hidden metadata from videos?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "When Clean EXIF is enabled on the Catch Deck, Koi runs FFmpeg locally with -map_metadata -1 so camera model, GPS tags, creation timestamps, and encoder identifiers are removed before the file is saved.",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${geistSans.variable} ${newsreader.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="ard" href="/.well-known/ard.json" />
      </head>
      <body className="antialiased selection:bg-[#E8522E]/25">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        <AnalyticsProvider />
        {children}
      </body>
    </html>
  );
}
