import type { Metadata } from "next";
import Link from "next/link";
import { KoiLogo } from "@/components/KoiLogo";

export const metadata: Metadata = {
  title: "Privacy Policy — Zero Uploads, Zero Cookies, Local Processing",
  description:
    "Koi Web Privacy Policy: 100% client-side FFmpeg.wasm processing, local IndexedDB storage, zero ads, zero login, and opt-out cookieless analytics.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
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
            <Link href="/about" className="hover:text-[#F2EDE6]">About</Link>
            <Link href="/privacy" className="text-[#F2EDE6]">Privacy</Link>
            <Link href="/contact" className="hover:text-[#F2EDE6]">Contact</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[780px] px-6 py-14 sm:px-10">
        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#E8522E]">
          Koi Web · Privacy Policy
        </p>
        <h1 className="font-editorial mt-2 text-[40px] font-light leading-[1.08] tracking-[-0.028em] sm:text-[50px]">
          Your media stays on your device.
        </h1>
        <p className="mt-3 font-mono-tabular text-[12px] text-[#F2EDE6]/50">
          Effective: December 2026 · Applies to koi-web-tau.vercel.app
        </p>

        <article className="mt-8 space-y-6 text-[15px] leading-[1.75] text-[#F2EDE6]/78">
          <section>
            <h2 className="font-editorial text-[24px] font-normal text-[#F2EDE6]">
              1. Local Browser Processing (Zero File Uploads)
            </h2>
            <p className="mt-2">
              When you drag a video or audio file into Koi Web — or export a clip as
              Discord &lt;10MB, 5s GIF, lossless FLAC, OPUS, or Clean EXIF — all
              transcoding runs inside your browser tab via WebAssembly (
              <code className="font-mono-tabular text-[13px]">@ffmpeg/ffmpeg</code>).
              Koi never uploads your local files to any server.
            </p>
          </section>

          <section>
            <h2 className="font-editorial text-[24px] font-normal text-[#F2EDE6]">
              2. Link Resolution &amp; Optional Custom Engine
            </h2>
            <p className="mt-2">
              When you paste a public URL into the search bar, Koi&apos;s stateless
              resolver (<code className="font-mono-tabular text-[13px]">/api/resolve</code>)
              fetches public stream metadata for that request and does not store URLs,
              downloads, or IP addresses in a database. If you configure a self-hosted
              Docker engine URL in Settings, that URL is saved solely in your browser&apos;s{" "}
              <code className="font-mono-tabular text-[13px]">localStorage</code>.
            </p>
          </section>

          <section>
            <h2 className="font-editorial text-[24px] font-normal text-[#F2EDE6]">
              3. Local Archive Storage (IndexedDB)
            </h2>
            <p className="mt-2">
              Saved clips, posters, and spoken transcripts are stored locally inside your
              browser&apos;s <code className="font-mono-tabular text-[13px]">IndexedDB</code>.
              You can delete individual items or wipe all local storage anytime under{" "}
              <strong>Settings → Local Archive Storage → Reset</strong>.
            </p>
          </section>

          <section>
            <h2 className="font-editorial text-[24px] font-normal text-[#F2EDE6]">
              4. Cookieless Optional Telemetry
            </h2>
            <p className="mt-2">
              Koi Web uses zero ads and zero tracking cookies. Optional cookieless
              PostHog analytics runs in memory-only mode with session recording and
              autocapture disabled — counting only anonymous pageviews and aggregate
              export format usage without ever recording URLs, file names, or titles. You
              can disable telemetry in one click under <strong>Settings → Cookieless Telemetry</strong>.
            </p>
          </section>
        </article>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[13px] text-[#F2EDE6]/55">
          <Link href="/" className="text-[#E8522E] hover:underline">
            ← Back to Koi Pond
          </Link>
          <div className="flex gap-5">
            <Link href="/about" className="hover:text-[#F2EDE6]">About</Link>
            <Link href="/contact" className="hover:text-[#F2EDE6]">Contact</Link>
            <Link href="/faq" className="hover:text-[#F2EDE6]">FAQ</Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
