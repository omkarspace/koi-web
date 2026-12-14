import type { Metadata } from "next";
import Link from "next/link";
import { KoiLogo } from "@/components/KoiLogo";

export const metadata: Metadata = {
  title: "Guide — Browser Video Downloader & Local FFmpeg.wasm Toolkit",
  description:
    "How to download streams, compress videos under 10MB for Discord, create 5-second GIFs, extract lossless FLAC audio, and strip EXIF metadata locally in your browser with Koi Web.",
  alternates: { canonical: "/guide" },
};

export default function GuidePage() {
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
            <Link href="/guide" className="text-[#F2EDE6]">Guide</Link>
            <Link href="/faq" className="hover:text-[#F2EDE6]">FAQ</Link>
            <Link href="/compare" className="hover:text-[#F2EDE6]">Compare</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[780px] px-6 py-14 sm:px-10">
        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#E8522E]">
          Koi Web · Technical Guide
        </p>
        <h1 className="font-editorial mt-2 text-[40px] font-light leading-[1.08] tracking-[-0.028em] sm:text-[50px]">
          How Koi saves &amp; converts media locally in your browser.
        </h1>
        <p className="mt-4 text-[15.5px] leading-relaxed text-[#F2EDE6]/72">
          Koi Web is a free, MIT-licensed browser media downloader and local{" "}
          <code className="font-mono-tabular text-[13.5px] text-[#F2EDE6]">FFmpeg.wasm</code>{" "}
          toolkit. Every compression, GIF export, audio extraction, and metadata strip
          executes directly inside your browser tab — nothing is uploaded to a third-party
          server.
        </p>

        <article className="mt-12 space-y-10 text-[15px] leading-[1.7] text-[#F2EDE6]/80">
          <section>
            <h2 className="font-editorial text-[28px] font-normal text-[#F2EDE6]">
              1. Quick Start: Catch a Link or Drop a File
            </h2>
            <ol className="mt-3 list-decimal space-y-2.5 pl-5">
              <li>
                <strong>Paste a media URL</strong> from Reddit, Bluesky, X (Twitter),
                YouTube, or any direct{" "}
                <code className="font-mono-tabular text-[13px]">.mp4 / .webm / .mov / .mp3</code>{" "}
                link into the <Link href="/" className="text-[#E8522E] underline underline-offset-4">Koi Pond search bar</Link>{" "}
                — or drag a local video/audio file anywhere onto the window.
              </li>
              <li>
                <strong>Pick your export stop on the Catch Deck:</strong> choose{" "}
                <strong>Discord &lt;10MB</strong>, <strong>5s GIF</strong>,{" "}
                <strong>1080p MP4</strong>, <strong>Lossless FLAC</strong>, or{" "}
                <strong>OPUS</strong>.
              </li>
              <li>
                <strong>Toggle Clean EXIF</strong> to run{" "}
                <code className="font-mono-tabular text-[13px]">-map_metadata -1</code>{" "}
                locally, removing camera identifiers, GPS coordinates, and encoder tags.
              </li>
              <li>
                <strong>Save &amp; archive:</strong> Koi downloads the clean file straight
                to your computer and stores a local copy (plus searchable spoken captions)
                inside your browser&apos;s <code className="font-mono-tabular text-[13px]">IndexedDB</code>.
              </li>
            </ol>
          </section>

          <section>
            <h2 className="font-editorial text-[28px] font-normal text-[#F2EDE6]">
              2. Built-in Client-Side FFmpeg.wasm Presets
            </h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-white/10 bg-[#0B181C]/70">
              <table className="w-full border-collapse text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] uppercase tracking-[0.08em] text-[#F2EDE6]/55">
                    <th className="px-4 py-3 font-medium">Preset</th>
                    <th className="px-4 py-3 font-medium">Output</th>
                    <th className="px-4 py-3 font-medium">How It Runs Locally</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  <tr>
                    <td className="px-4 py-3 font-medium text-[#F2EDE6]">Discord &lt;10MB</td>
                    <td className="font-mono-tabular px-4 py-3 text-[#E8522E]">MP4 (H.264)</td>
                    <td className="px-4 py-3">
                      Calculates target bitrate from clip duration to guarantee files stay under Discord&apos;s 10MB cap.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-[#F2EDE6]">5s GIF</td>
                    <td className="font-mono-tabular px-4 py-3 text-[#E8522E]">GIF (Palette)</td>
                    <td className="px-4 py-3">
                      Generates a custom 256-color palette (<code className="font-mono-tabular text-[12px]">palettegen/paletteuse</code>) for crisp, smooth loops.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-[#F2EDE6]">Lossless Audio</td>
                    <td className="font-mono-tabular px-4 py-3 text-[#E8522E]">FLAC / OPUS</td>
                    <td className="px-4 py-3">
                      Extracts lossless FLAC or lightweight OPUS audio for offline listening in Koi&apos;s audio dock.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-[#F2EDE6]">Clean EXIF</td>
                    <td className="font-mono-tabular px-4 py-3 text-[#E8522E]">Metadata-free</td>
                    <td className="px-4 py-3">
                      Strips GPS tags, device metadata, and encoder watermarks via <code className="font-mono-tabular text-[12px]">-map_metadata -1</code>.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="font-editorial text-[28px] font-normal text-[#F2EDE6]">
              3. Unlock 1,000+ Sites in 4K (Docker Engine or Android)
            </h2>
            <p className="mt-2">
              Because web browsers cannot execute Python binaries natively, Koi Web&apos;s
              zero-cost serverless resolver supports direct media links, Reddit, Bluesky,
              X/Twitter, and YouTube metadata/transcripts out of the box. For full 4K
              streaming across 1,000+ sites, you have two free open-source options:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                <strong>Optional Docker Engine:</strong> Deploy the included{" "}
                <a
                  href="https://github.com/omkarspace/koi-web/tree/main/engine"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#E8522E] underline underline-offset-4"
                >
                  koi-engine Dockerfile
                </a>{" "}
                on Render, Hugging Face Spaces, Koyeb, or localhost and paste its URL inside{" "}
                <strong>Settings → Custom yt-dlp Engine</strong>.
              </li>
              <li>
                <strong>Koi Android App (v4.1.0):</strong> Install the{" "}
                <a
                  href="https://github.com/omkarspace/koi/releases/latest"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#E8522E] underline underline-offset-4"
                >
                  free MIT Android APK
                </a>{" "}
                which embeds <code className="font-mono-tabular text-[13px]">yt-dlp</code>{" "}
                and <code className="font-mono-tabular text-[13px]">FFmpeg</code> directly
                on your phone — 100% on-device with zero servers.
              </li>
            </ul>
          </section>
        </article>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[13px] text-[#F2EDE6]/55">
          <Link href="/" className="text-[#E8522E] hover:underline">
            ← Back to Koi Pond
          </Link>
          <div className="flex gap-5">
            <Link href="/faq" className="hover:text-[#F2EDE6]">FAQ</Link>
            <Link href="/compare" className="hover:text-[#F2EDE6]">Compare</Link>
            <a href="/llms.txt" className="hover:text-[#F2EDE6]">llms.txt</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
