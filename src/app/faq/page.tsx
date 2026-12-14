import type { Metadata } from "next";
import Link from "next/link";
import { KoiLogo } from "@/components/KoiLogo";

export const metadata: Metadata = {
  title: "FAQ — Privacy, Discord <10MB, FFmpeg.wasm & Supported Sites",
  description:
    "Direct answers to common questions about Koi Web: privacy, zero-upload FFmpeg.wasm compression, Discord <10MB exports, EXIF stripping, supported platforms, and Koi Android.",
  alternates: { canonical: "/faq" },
};

const FAQS = [
  {
    q: "What is Koi Web?",
    a: "Koi Web is a free, MIT open-source browser media downloader and local FFmpeg.wasm toolkit. It lets you save videos and audio, compress clips under 10MB for Discord, make 5-second GIFs, extract lossless FLAC or OPUS audio, and strip EXIF metadata directly inside your browser with zero ads and zero login.",
  },
  {
    q: "Are my files uploaded to any server when compressing videos?",
    a: "No. All transcoding — including Discord <10MB compression, 5s GIF palette generation, FLAC/OPUS audio extraction, and EXIF stripping — runs 100% locally in your browser using WebAssembly (@ffmpeg/ffmpeg). Your local video and audio files never leave your device.",
  },
  {
    q: "How do I compress a video under 10MB for Discord without uploading it?",
    a: "Open Koi Web, drag your MP4, MOV, or MKV file onto the pond (or paste a link), select the Discord <10MB preset on the Catch Deck, and click Catch. Koi computes the exact video bitrate for your clip length and encodes it locally in your browser.",
  },
  {
    q: "Does Koi strip EXIF and hidden tracking metadata from saved videos?",
    a: "Yes. Enabling the Clean EXIF toggle applies FFmpeg's -map_metadata -1 flag locally before saving, stripping GPS coordinates, camera/phone models, creation timestamps, and platform encoder identifiers.",
  },
  {
    q: "Which websites work on Koi Web out of the box?",
    a: "Out of the box at $0/mo, Koi Web resolves direct media URLs (.mp4, .webm, .mov, .mp3, .wav, .m4a), Reddit videos, Bluesky videos, X/Twitter posts, and YouTube metadata plus searchable spoken captions — alongside local file drag-and-drop. Connecting the optional self-hosted Docker yt-dlp engine or using Koi Android unlocks 1,000+ sites in up to 4K.",
  },
  {
    q: "What is the difference between Koi Web and Koi Android?",
    a: "Koi Web runs in any desktop or mobile browser with client-side FFmpeg.wasm and an IndexedDB archive vault. Koi Android (v4.1.0, free MIT APK) embeds native yt-dlp and FFmpeg directly on your Android device so all 1,000+ sites download 100% on-device without any external server.",
  },
  {
    q: "Does Koi use ads, paywalls, or tracking cookies?",
    a: "No. Koi has zero ads, zero popups, zero accounts, and zero tracking cookies. Optional cookieless PostHog page/format counts never log URLs or filenames and can be disabled with one click inside Settings.",
  },
  {
    q: "Where are my saved videos and transcripts stored?",
    a: "Saved media blobs, posters, and .vtt/.srt spoken transcripts stay locally in your browser's IndexedDB storage. You can search transcripts across your archive or reset local storage anytime in Settings.",
  },
];

export default function FaqPage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <div className="min-h-dvh bg-[#071114] text-[#F2EDE6]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <header className="border-b border-white/10 px-6 py-4 sm:px-10">
        <div className="mx-auto flex max-w-[780px] items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <KoiLogo size={24} />
            <span className="font-editorial text-[22px] italic leading-none">koi</span>
          </Link>
          <nav aria-label="Documentation" className="flex items-center gap-5 text-[13px] text-[#F2EDE6]/70">
            <Link href="/" className="hover:text-[#F2EDE6]">Pond</Link>
            <Link href="/guide" className="hover:text-[#F2EDE6]">Guide</Link>
            <Link href="/faq" className="text-[#F2EDE6]">FAQ</Link>
            <Link href="/compare" className="hover:text-[#F2EDE6]">Compare</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[780px] px-6 py-14 sm:px-10">
        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#E8522E]">
          Koi Web · Frequently Asked Questions
        </p>
        <h1 className="font-editorial mt-2 text-[40px] font-light leading-[1.08] tracking-[-0.028em] sm:text-[50px]">
          Straight answers about Koi.
        </h1>

        <dl className="mt-10 divide-y divide-white/10">
          {FAQS.map((item) => (
            <div key={item.q} className="py-6">
              <dt className="font-editorial text-[22px] font-normal text-[#F2EDE6]">
                {item.q}
              </dt>
              <dd className="mt-2 text-[14.5px] leading-[1.7] text-[#F2EDE6]/74">
                {item.a}
              </dd>
            </div>
          ))}
        </dl>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[13px] text-[#F2EDE6]/55">
          <Link href="/" className="text-[#E8522E] hover:underline">
            ← Back to Koi Pond
          </Link>
          <div className="flex gap-5">
            <Link href="/guide" className="hover:text-[#F2EDE6]">Guide</Link>
            <Link href="/compare" className="hover:text-[#F2EDE6]">Compare</Link>
            <a href="/llms.txt" className="hover:text-[#F2EDE6]">llms.txt</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
