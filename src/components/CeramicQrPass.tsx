"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Smartphone } from "lucide-react";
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
      // ignore clipboard denial
    }
  };

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-between overflow-hidden px-6 pb-8 pt-6">
      {/* Concentric Ambient Rings */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-[320px] w-[320px] rounded-full border border-[var(--koi-accent)]/30" />
        <div className="absolute h-[410px] w-[410px] rounded-full border border-[var(--koi-accent)]/15" />
      </div>

      {/* Top Spatial Bar */}
      <div className="relative z-10 flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          className="font-mono-tabular text-[11.5px] font-semibold text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
        >
          ← POND
        </button>

        <div className="flex rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-1">
          <button
            type="button"
            onClick={() => setMode("media")}
            className={`font-mono-tabular rounded-full px-3 py-1 text-[10px] font-semibold transition ${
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
            className={`font-mono-tabular inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-semibold transition ${
              mode === "android"
                ? "bg-[var(--koi-accent)] text-white"
                : "text-[var(--koi-muted)]"
            }`}
          >
            <Smartphone className="h-3 w-3" />
            ANDROID APK
          </button>
        </div>
      </div>

      {/* Notched Ceramic Boarding-Pass Ticket */}
      <div className="relative z-10 my-6 rounded-[32px] border-2 border-[var(--koi-accent)] bg-[var(--koi-ticket-bg)] p-6 text-[var(--koi-ticket-ink)] shadow-[0_28px_60px_rgba(0,0,0,0.45)]">
        {/* Boarding-Pass Side Notches */}
        <div className="absolute -left-3.5 top-[66%] h-7 w-7 rounded-full bg-[var(--koi-bg)]" />
        <div className="absolute -right-3.5 top-[66%] h-7 w-7 rounded-full bg-[var(--koi-bg)]" />

        <div className="font-mono-tabular flex justify-between text-[10px] font-semibold opacity-65">
          <span>{mode === "android" ? "KOI ANDROID · MIT" : "KOI BEAM PASS"}</span>
          <span>0 CLOUD · DIRECT</span>
        </div>

        {/* Scannable High-EC SVG QR with Centered Koi Mark */}
        <div className="relative mx-auto my-5 flex h-[220px] w-[220px] items-center justify-center">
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

          <button
            type="button"
            onClick={handleCopy}
            className="font-mono-tabular mt-4 inline-flex items-center gap-1.5 rounded-full border border-current/20 px-4 py-2 text-[11px] font-semibold transition hover:border-[var(--koi-accent)] hover:text-[var(--koi-accent)]"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "COPIED TO CLIPBOARD" : "COPY HANDOFF LINK"}
          </button>

          <div className="font-mono-tabular mt-3 text-[10px] opacity-65">
            {mode === "android"
              ? "Scan on Android 10–15 · 1,000+ Sites On-Device"
              : "Scan on phone, tablet or TV · Instant Handoff"}
          </div>
        </div>
      </div>

      {/* Close Button */}
      <button
        type="button"
        onClick={onClose}
        className="font-mono-tabular relative z-10 w-full rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] py-3.5 text-[11.5px] font-semibold tracking-[0.12em] text-[var(--koi-ink)] transition hover:border-[var(--koi-accent)]/45"
      >
        CLOSE PASS
      </button>
    </div>
  );
}
