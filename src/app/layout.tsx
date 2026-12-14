import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { AnalyticsProvider } from "@/components/AnalyticsProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Koi Web — Drop a stream. Keep it still.",
  description:
    "Free, MIT open-source, browser-first media archiver, on-device FFmpeg.wasm Share-Ready studio (Discord <10MB, 5s GIF, Clean EXIF), Offline Video Brain & Still Cinema. Zero ads, zero logins.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "Koi Web — Drop a stream. Keep it still.",
    description:
      "Living Zen Pond UX, Leica rotary format dial, client-side FFmpeg.wasm Share-Ready, spoken transcript search & Still Cinema.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0D0C0B",
  width: "device-width",
  initialScale: 1,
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
      className={`${plusJakarta.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased selection:bg-[#FF5E3A]/30">
        <AnalyticsProvider />
        {children}
      </body>
    </html>
  );
}
