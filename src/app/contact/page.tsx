import type { Metadata } from "next";
import Link from "next/link";
import { KoiLogo } from "@/components/KoiLogo";

export const metadata: Metadata = {
  title: "Contact — Support, Bug Reports & Security Disclosures",
  description:
    "Reach the Koi Web and Koi Android maintainer for technical support, open-source bug reports, feature requests, or responsible security disclosures.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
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
            <Link href="/privacy" className="hover:text-[#F2EDE6]">Privacy</Link>
            <Link href="/contact" className="text-[#F2EDE6]">Contact</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[780px] px-6 py-14 sm:px-10">
        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-[#E8522E]">
          Contact &amp; Support
        </p>
        <h1 className="font-editorial mt-2 text-[40px] font-light leading-[1.08] tracking-[-0.028em] sm:text-[50px]">
          Get in touch with Koi.
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-[#F2EDE6]/74">
          Koi is maintained in the open by Omkar Kamble (omkarspace). Whether you want
          to report a broken site resolver, request a new FFmpeg.wasm preset, or disclose
          a security issue, you can reach us directly through any of the channels below.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#0B181C]/70 p-5">
            <h2 className="font-editorial text-[22px] text-[#F2EDE6]">Direct Email</h2>
            <p className="mt-1.5 text-[14px] text-[#F2EDE6]/70">
              For general inquiries, press, or private security disclosures:
            </p>
            <a
              href="mailto:omkarspace@gmail.com"
              className="font-mono-tabular mt-3 inline-block text-[13.5px] text-[#E8522E] underline underline-offset-4"
            >
              omkarspace@gmail.com
            </a>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0B181C]/70 p-5">
            <h2 className="font-editorial text-[22px] text-[#F2EDE6]">GitHub Issues</h2>
            <p className="mt-1.5 text-[14px] text-[#F2EDE6]/70">
              Track open bugs, self-hosted Docker tips, and roadmap milestones:
            </p>
            <div className="mt-3 flex flex-col gap-1.5 text-[13.5px]">
              <a
                href="https://github.com/omkarspace/koi-web/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#E8522E] underline underline-offset-4"
              >
                github.com/omkarspace/koi-web/issues →
              </a>
              <a
                href="https://github.com/omkarspace/koi/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#E8522E] underline underline-offset-4"
              >
                github.com/omkarspace/koi/issues (Android) →
              </a>
            </div>
          </div>
        </div>

        <section className="mt-8 space-y-3 rounded-xl border border-white/10 bg-[#0B181C]/50 p-5 text-[14px] leading-relaxed text-[#F2EDE6]/74">
          <h2 className="font-editorial text-[22px] text-[#F2EDE6]">
            Responsible Security Disclosures &amp; Open-Source Maintenance
          </h2>
          <p>
            If you discover a security issue in Koi Web (such as an SSRF bypass in{" "}
            <code className="font-mono-tabular text-[12.5px]">/api/resolve</code> or{" "}
            <code className="font-mono-tabular text-[12.5px]">/api/proxy</code>) or in
            the Koi Android APK, please email{" "}
            <a
              href="mailto:omkarspace@gmail.com"
              className="text-[#E8522E] underline underline-offset-4"
            >
              omkarspace@gmail.com
            </a>{" "}
            directly before opening a public issue. Reports are reviewed by the
            maintainer in Pune, India, and patched transparently in the MIT repositories.
          </p>
        </section>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[13px] text-[#F2EDE6]/55">
          <Link href="/" className="text-[#E8522E] hover:underline">
            ← Back to Koi Pond
          </Link>
          <div className="flex gap-5">
            <Link href="/about" className="hover:text-[#F2EDE6]">About</Link>
            <Link href="/privacy" className="hover:text-[#F2EDE6]">Privacy</Link>
            <Link href="/guide" className="hover:text-[#F2EDE6]">Guide</Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
