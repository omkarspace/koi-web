import type { Metadata } from "next";
import Link from "next/link";
import { KoiLogo } from "@/components/KoiLogo";

export const metadata: Metadata = {
  title: "Compare — Koi vs Cobalt, Seal, YTDLnis & Online Downloaders",
  description:
    "Factual comparison of Koi Web & Koi Android against Cobalt, Seal, YTDLnis, and ad-supported online video downloaders across privacy, Discord <10MB compression, FFmpeg.wasm, and transcripts.",
  alternates: { canonical: "/compare" },
};

const ROWS = [
  {
    feature: "Open source & zero ads",
    koiWeb: "Yes (MIT)",
    koiAndroid: "Yes (MIT)",
    cobalt: "Yes",
    sealYtdlnis: "Yes (GPL)",
    typicalWeb: "No (ads/popups)",
  },
  {
    feature: "Zero login / zero paywall",
    koiWeb: "Yes",
    koiAndroid: "Yes",
    cobalt: "Yes",
    sealYtdlnis: "Yes",
    typicalWeb: "Often paywalled",
  },
  {
    feature: "100% in-browser FFmpeg.wasm",
    koiWeb: "Yes (zero upload)",
    koiAndroid: "Native on-device",
    cobalt: "Server-side",
    sealYtdlnis: "Native on-device",
    typicalWeb: "Server upload",
  },
  {
    feature: "One-click Discord <10MB export",
    koiWeb: "Built-in",
    koiAndroid: "Built-in",
    cobalt: "No",
    sealYtdlnis: "Manual command",
    typicalWeb: "Separate tool",
  },
  {
    feature: "5s Palette GIF & Clean EXIF",
    koiWeb: "Built-in",
    koiAndroid: "Built-in",
    cobalt: "Metadata option",
    sealYtdlnis: "Manual flags",
    typicalWeb: "Watermarked",
  },
  {
    feature: "Offline Archive & Spoken Transcript Search",
    koiWeb: "IndexedDB + Still Cinema",
    koiAndroid: "On-device Vault",
    cobalt: "No",
    sealYtdlnis: "Basic history",
    typicalWeb: "No",
  },
  {
    feature: "1,000+ yt-dlp sites (4K)",
    koiWeb: "Via optional Docker engine",
    koiAndroid: "Built-in on-device",
    cobalt: "Supported list",
    sealYtdlnis: "Built-in on-device",
    typicalWeb: "Limited / throttled",
  },
];

export default function ComparePage() {
  return (
    <div className="min-h-dvh bg-[#071114] text-[#F2EDE6]">
      <header className="border-b border-white/10 px-6 py-4 sm:px-10">
        <div className="mx-auto flex max-w-[920px] items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <KoiLogo size={24} />
            <span className="font-editorial text-[22px] italic leading-none">koi</span>
          </Link>
          <nav aria-label="Documentation" className="flex items-center gap-5 text-[13px] text-[#F2EDE6]/70">
            <Link href="/" className="hover:text-[#F2EDE6]">Pond</Link>
            <Link href="/guide" className="hover:text-[#F2EDE6]">Guide</Link>
            <Link href="/faq" className="hover:text-[#F2EDE6]">FAQ</Link>
            <Link href="/compare" className="text-[#F2EDE6]">Compare</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[920px] px-6 py-14 sm:px-10">
        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#E8522E]">
          Koi · Honest Comparison
        </p>
        <h1 className="font-editorial mt-2 text-[40px] font-light leading-[1.08] tracking-[-0.028em] sm:text-[50px]">
          Koi vs. Cobalt, Seal, YTDLnis &amp; ad-heavy downloaders.
        </h1>
        <p className="mt-4 max-w-[680px] text-[15px] leading-relaxed text-[#F2EDE6]/72">
          Great open-source tools like Cobalt, Seal, and YTDLnis already solve basic
          downloading well. Koi focuses on what happens <em>after</em> you grab a link:
          share-ready Discord &lt;10MB exports, crisp 5-second GIFs, EXIF stripping,
          and searchable spoken transcripts — all with zero ads.
        </p>

        <div className="mt-10 overflow-x-auto rounded-xl border border-white/10 bg-[#0B181C]/75">
          <table className="w-full min-w-[680px] border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-[0.08em] text-[#F2EDE6]/55">
                <th className="px-4 py-3.5 font-medium">Capability</th>
                <th className="px-4 py-3.5 font-medium text-[#E8522E]">Koi Web</th>
                <th className="px-4 py-3.5 font-medium text-[#E8522E]">Koi Android</th>
                <th className="px-4 py-3.5 font-medium">Cobalt</th>
                <th className="px-4 py-3.5 font-medium">Seal / YTDLnis</th>
                <th className="px-4 py-3.5 font-medium">Ad-heavy sites</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-[#F2EDE6]/80">
              {ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="px-4 py-3 font-medium text-[#F2EDE6]">{row.feature}</td>
                  <td className="px-4 py-3 text-[#F2EDE6]">{row.koiWeb}</td>
                  <td className="px-4 py-3 text-[#F2EDE6]">{row.koiAndroid}</td>
                  <td className="px-4 py-3">{row.cobalt}</td>
                  <td className="px-4 py-3">{row.sealYtdlnis}</td>
                  <td className="px-4 py-3 text-[#F2EDE6]/55">{row.typicalWeb}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section className="mt-10 grid gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#0B181C]/60 p-5">
            <h2 className="font-editorial text-[22px] text-[#F2EDE6]">
              When to use Koi Web
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#F2EDE6]/72">
              Use Koi Web on desktop or laptop when you want zero-install FFmpeg.wasm
              compression (Discord &lt;10MB, 5s GIF, lossless FLAC, Clean EXIF), quick
              Reddit/Bluesky/X/direct link catches, or an offline browser transcript vault.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B181C]/60 p-5">
            <h2 className="font-editorial text-[22px] text-[#F2EDE6]">
              When to use Koi Android
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#F2EDE6]/72">
              Use the native{" "}
              <a
                href="https://github.com/omkarspace/koi/releases/latest"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#E8522E] underline underline-offset-4"
              >
                Koi Android APK
              </a>{" "}
              when you want 1,000+ yt-dlp sites (including 4K YouTube &amp; Instagram)
              100% on-device with no server or Docker setup required.
            </p>
          </div>
        </section>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[13px] text-[#F2EDE6]/55">
          <Link href="/" className="text-[#E8522E] hover:underline">
            ← Back to Koi Pond
          </Link>
          <div className="flex gap-5">
            <Link href="/guide" className="hover:text-[#F2EDE6]">Guide</Link>
            <Link href="/faq" className="hover:text-[#F2EDE6]">FAQ</Link>
            <a href="/llms.txt" className="hover:text-[#F2EDE6]">llms.txt</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
