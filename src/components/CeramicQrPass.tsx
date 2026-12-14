"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, ExternalLink } from "lucide-react";
import type { PondMediaItem, PondTheme } from "@/lib/types";
import { KoiLogo } from "./KoiLogo";

const ANDROID_RELEASE_URL = "https://github.com/omkarspace/koi/releases/latest";

export function CeramicQrPass({
  item,
  theme,
}: {
  item: PondMediaItem | null;
  theme: PondTheme;
  onClose?: () => void;
}) {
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
      color: { dark: isDark ? "#161412" : "#F4EFE8", light: "#00000000" },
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
    <div className="relative flex min-h-[calc(100dvh-64px)] flex-col items-center justify-center px-6 py-10">
      {/* Quiet Mode Switch */}
      <div className="mb-7 inline-flex rounded-lg border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-1">
        <button
          type="button"
          onClick={() => setMode("media")}
          className={`rounded-md px-3.5 py-1.5 text-[12px] font-medium transition ${
            mode === "media"
              ? "bg-[var(--koi-bg)] text-[var(--koi-ink)] shadow-sm"
              : "text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
          }`}
        >
          Media Pass
        </button>
        <button
          type="button"
          onClick={() => setMode("android")}
          className={`rounded-md px-3.5 py-1.5 text-[12px] font-medium transition ${
            mode === "android"
              ? "bg-[var(--koi-bg)] text-[var(--koi-ink)] shadow-sm"
              : "text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
          }`}
        >
          Koi Android APK
        </button>
      </div>

      {/* Notched Ceramic Boarding Pass */}
      <div className="relative w-full max-w-[340px] rounded-[26px] border border-[var(--koi-accent)] bg-[var(--koi-ticket-bg)] p-6 text-[var(--koi-ticket-ink)] shadow-2xl">
        <div className="absolute -left-3 top-[67%] h-6 w-6 rounded-full bg-[var(--koi-bg)]" />
        <div className="absolute -right-3 top-[67%] h-6 w-6 rounded-full bg-[var(--koi-bg)]" />

        <div className="font-mono-tabular flex justify-between text-[10px] opacity-60">
          <span>{mode === "android" ? "ANDROID · MIT" : "DIRECT PASS"}</span>
          <span>0 CLOUD</span>
        </div>

        <div className="relative mx-auto my-5 flex h-[212px] w-[212px] items-center justify-center">
          <div
            className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <div className="absolute flex h-11 w-11 items-center justify-center rounded-xl border-[3px] border-[var(--koi-ticket-bg)] bg-[#131110]">
            <KoiLogo size={36} />
          </div>
        </div>

        <div className="my-4 border-t border-dashed border-current/25" />

        <div className="text-center">
          <div className="font-editorial text-[24px] leading-tight">
            {mode === "android"
              ? "Koi v4.1.0 for Android"
              : item?.title || "Koi Web Session"}
          </div>
          <div className="font-mono-tabular mt-1 truncate text-[11px] text-[var(--koi-accent)]">
            {qrTargetUrl.replace(/^https?:\/\//, "")}
          </div>
        </div>
      </div>

      {/* Clean Minimal Utility Links */}
      <div className="mt-6 flex items-center gap-4 text-[12.5px] font-medium">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-[var(--koi-ink)] hover:text-[var(--koi-accent)]"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy link"}
        </button>
        <span className="text-[var(--koi-rim-strong)]">·</span>
        <a
          href={ANDROID_RELEASE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
        >
          GitHub Releases
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
