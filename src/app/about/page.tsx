import type { Metadata } from "next";
import Link from "next/link";
import { KoiLogo } from "@/components/KoiLogo";

export const metadata: Metadata = {
  title: "About — Independent MIT Open-Source Media Toolkit",
  description:
    "About Koi Web and Koi Android: an independent, MIT-licensed open-source media archiver and local FFmpeg.wasm toolkit built by Omkar Kamble with zero ads and zero login.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="min-h-dvh bg-[#071114] text-[#F2EDE6]">
      <header className="border-b border-white/10 px-6 py-4 sm:px-10">
        <div className="mx-auto flex max-w-[780px] items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <KoiLogo size={24} />
            <span className="font-editorial text-[22px] italic leading-none">koi</span>
          </Link>
          <nav aria-label="Documentation" className="flex items-center gap-5 text-[13px] text-[#F2EDE6]/70">
            <Link href="/" className="hover:text-[#F2EDE6]">Pond</Link>
            <Link href="/guide" className="hover:text-[#F2EDE6]">Guide</Link>
            <Link href="/faq" className="hover:text-[#F2EDE6]">FAQ</Link>
            <Link href="/about" className="text-[#F2EDE6]">About</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[780px] px-6 py-14 sm:px-10">
        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#E8522E]">
          About Koi
        </p>
        <h1 className="font-editorial mt-2 text-[40px] font-light leading-[1.08] tracking-[-0.028em] sm:text-[50px]">
          A calm, open-source tool for saving &amp; cleaning media.
        </h1>

        <article className="mt-8 space-y-6 text-[15px] leading-[1.75] text-[#F2EDE6]/78">
          <p>
            Most online video downloaders and file compressors bury a simple utility
            under pop-up ads, fake download buttons, watermarks, paywalls, and cloud
            uploads. <strong>Koi</strong> was built by independent developer{" "}
            <a
              href="https://github.com/omkarspace"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#E8522E] underline underline-offset-4"
            >
              Omkar Kamble (omkarspace)
            </a>{" "}
            as a quiet, trustworthy, MIT-licensed alternative.
          </p>

          <h2 className="font-editorial pt-2 text-[26px] font-normal text-[#F2EDE6]">
            Two Open-Source Apps, One Philosophy
          </h2>
          <ul className="list-disc space-y-2.5 pl-5">
            <li>
              <strong>Koi Web</strong> (<a href="https://github.com/omkarspace/koi-web" target="_blank" rel="noopener noreferrer" className="text-[#E8522E] underline underline-offset-4">github.com/omkarspace/koi-web</a>):
              Runs directly in your browser using Next.js and{" "}
              <code className="font-mono-tabular text-[13px]">@ffmpeg/ffmpeg</code>{" "}
              WebAssembly. Compress videos under 10MB for Discord, generate 5-second
              palette GIFs, extract lossless FLAC/OPUS audio, strip EXIF metadata, and
              search spoken transcripts in a local IndexedDB vault.
            </li>
            <li>
              <strong>Koi Android</strong> (<a href="https://github.com/omkarspace/koi" target="_blank" rel="noopener noreferrer" className="text-[#E8522E] underline underline-offset-4">github.com/omkarspace/koi</a>):
              Native Kotlin and Jetpack Compose Android app embedding{" "}
              <code className="font-mono-tabular text-[13px]">yt-dlp</code> and{" "}
              <code className="font-mono-tabular text-[13px]">FFmpeg</code> directly
              on-device for 1,000+ sites with zero servers.
            </li>
          </ul>

          <h2 className="font-editorial pt-2 text-[26px] font-normal text-[#F2EDE6]">
            Open Verification &amp; Transparency
          </h2>
          <p>
            Every line of Koi Web and Koi Android is publicly auditable under the MIT
            License. No login walls, no hidden crypto miners, no server-side media
            retention, and full user control over local storage and optional cookieless
            telemetry.
          </p>
        </article>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[13px] text-[#F2EDE6]/55">
          <Link href="/" className="text-[#E8522E] hover:underline">
            ← Back to Koi Pond
          </Link>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-[#F2EDE6]">Privacy</Link>
            <Link href="/contact" className="hover:text-[#F2EDE6]">Contact</Link>
            <Link href="/compare" className="hover:text-[#F2EDE6]">Compare</Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
