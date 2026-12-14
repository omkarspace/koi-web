"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { ArrowLeft, Check, Copy, ExternalLink, Smartphone, Wifi } from "lucide-react";
import type { PondMediaItem, PondTheme } from "@/lib/types";
import { KoiLogo } from "./KoiLogo";

interface CeramicQrPassProps {
  item: PondMediaItem | null;
  theme: PondTheme;
  onClose: () => void;
}

const ANDROID_RELEASE_URL = "https://github.com/omkarspace/koi/releases/latest";

export function CeramicQrPass({ item, theme, onClose }: CeramicQrPassProps) {
  const [mode, setMode] = useState<"media" | "android">(
    item?.sourceUrl || item?.directUrl ? "media" : "android"
  );
  const [qrSvg, setQrSvg] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const qrTargetUrl =
    mode === "media" && (item?.directUrl || item?.sourceUrl)
      ? item.directUrl || item.sourceUrl || ANDROID_RELEASE_URL
      : ANDROID_RELEASE_URL;

  const isDark = theme === "dark";

  useEffect(() => {
    let mounted = true;
    QRCode.toString(qrTargetUrl, {
      type: "svg",
      errorCorrectionLevel: "H",
      margin: 1,
      color: {
        dark: isDark ? "#171412" : "#F6F1EA",
        light: "#00000000",
      },
    })
      .then((svg) => {
        if (mounted) setQrSvg(svg);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [qrTargetUrl, isDark]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrTargetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1040px] px-4 py-6 sm:px-8 lg:py-10">
      <div className="mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          className="font-mono-tabular inline-flex items-center gap-2 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-4 py-2 text-[11.5px] font-semibold text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          BACK TO LIVING POND
        </button>

        <div className="flex rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-1">
          <button
            type="button"
            onClick={() => setMode("media")}
            className={`font-mono-tabular rounded-full px-3.5 py-1.5 text-[10.5px] font-semibold transition ${
              mode === "media"
                ? "bg-[var(--koi-accent)] text-white"
                : "text-[var(--koi-muted)]"
            }`}
          >
            MEDIA PASS
          </button>
          <button
            type="button"
            onClick={() => setMode("android")}
            className={`font-mono-tabular inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[10.5px] font-semibold transition ${
              mode === "android"
                ? "bg-[var(--koi-accent)] text-white"
                : "text-[var(--koi-muted)]"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            ANDROID APK
          </button>
        </div>
      </div>

      {/* Widescreen 2-Column Ceramic Boarding-Pass Studio */}
      <div className="grid grid-cols-1 items-center gap-8 rounded-[36px] border border-[var(--koi-rim)] bg-[var(--koi-surf)]/65 p-6 backdrop-blur-md sm:p-10 md:grid-cols-12">
        {/* Left: Notched Ceramic Ticket */}
        <div className="relative flex justify-center md:col-span-6">
          <div className="relative w-full max-w-[360px] rounded-[32px] border-2 border-[var(--koi-accent)] bg-[var(--koi-ticket-bg)] p-6 text-[var(--koi-ticket-ink)] shadow-[0_28px_60px_rgba(0,0,0,0.45)]">
            <div className="absolute -left-3.5 top-[67%] h-7 w-7 rounded-full bg-[var(--koi-surf)]" />
            <div className="absolute -right-3.5 top-[67%] h-7 w-7 rounded-full bg-[var(--koi-surf)]" />

            <div className="font-mono-tabular flex justify-between text-[10px] font-semibold opacity-65">
              <span>{mode === "android" ? "KOI ANDROID · MIT" : "KOI BEAM PASS"}</span>
              <span>0 CLOUD · DIRECT</span>
            </div>

            <div className="relative mx-auto my-5 flex h-[224px] w-[224px] items-center justify-center">
              <div
                className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
              <div className="absolute flex h-12 w-12 items-center justify-center rounded-xl border-[3px] border-[var(--koi-ticket-bg)] bg-[#131110] shadow-md">
                <KoiLogo size={40} />
              </div>
            </div>

            <div className="my-4 border-t-2 border-dashed border-current/20" />

            <div className="text-center">
              <div className="font-editorial text-[20px] font-semibold leading-snug">
                {mode === "android"
                  ? "Koi v4.1.0 for Android"
                  : item?.title || "Koi Web Session"}
              </div>
              <div className="font-mono-tabular mt-1 truncate text-[11.5px] font-semibold text-[var(--koi-accent)]">
                {qrTargetUrl.replace(/^https?:\/\//, "")}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Handoff Controls & Android Companion */}
        <div className="space-y-5 md:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--koi-accent)]/35 bg-[var(--koi-accent-soft)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--koi-accent)] font-mono-tabular">
            <Wifi className="h-3.5 w-3.5" />
            CERAMIC QR HANDOFF · ZERO CLOUD
          </div>

          <h2 className="font-editorial text-[36px] leading-[1.08] text-[var(--koi-ink)] sm:text-[42px]">
            Beam to your phone.<br />
            <em className="text-[var(--koi-accent)]">Zero</em> cables or logins.
          </h2>

          <p className="text-[15px] leading-relaxed text-[var(--koi-muted)]">
            {mode === "android"
              ? "Point your Android camera at the Ceramic Boarding Pass to install Koi v4.1.0 directly from GitHub Releases — signed, Sigstore-attested, and capable of 1,000+ sites 100% on-device."
              : "Scan from your phone, tablet, or smart TV to open this saved stream immediately without signing into any cloud drive or messaging app."}
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="font-mono-tabular inline-flex items-center gap-2 rounded-full bg-[var(--koi-accent)] px-5 py-3 text-[11.5px] font-semibold text-white shadow-lg transition hover:brightness-110"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "COPIED LINK" : "COPY HANDOFF LINK"}
            </button>

            <a
              href={ANDROID_RELEASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-tabular inline-flex items-center gap-2 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-bg)] px-5 py-3 text-[11.5px] font-semibold text-[var(--koi-ink)] transition hover:border-[var(--koi-accent)]/50"
            >
              OPEN GITHUB RELEASES
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
