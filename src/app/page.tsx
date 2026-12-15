"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ClipboardPaste,
  Link2,
  Moon,
  Settings,
  Smartphone,
  Sun,
} from "lucide-react";
import {
  type FormatStopKey,
  type PondMediaItem,
  type PondTheme,
  type ResolvedMedia,
  type ShareModifiers,
  type SpatialView,
  type TranscriptCue,
} from "@/lib/types";
import {
  clearAllPondStorage,
  DEMO_ITEMS,
  deletePondItem,
  loadPondItems,
  savePondItem,
} from "@/lib/storage";
import { extractVideoPoster, transcodeInBrowser } from "@/lib/ffmpegClient";
import { trackEvent } from "@/lib/analytics";
import { KoiLogo } from "@/components/KoiLogo";
import { FullscreenPondBg } from "@/components/FullscreenPondBg";
import { RotaryCatchDeck } from "@/components/RotaryCatchDeck";
import { ArchiveVault } from "@/components/ArchiveVault";
import { StillCinema } from "@/components/StillCinema";
import { CeramicQrPass } from "@/components/CeramicQrPass";
import { AudioTapePuck } from "@/components/AudioTapePuck";
import { SettingsModal } from "@/components/SettingsModal";

export default function KoiWebApp() {
  const [theme, setTheme] = useState<PondTheme>("dark");
  const [view, setView] = useState<SpatialView>("pond");
  const [urlInput, setUrlInput] = useState("");
  const [items, setItems] = useState<PondMediaItem[]>(DEMO_ITEMS);
  const [resolvedMedia, setResolvedMedia] = useState<ResolvedMedia | null>(null);
  const [cinemaState, setCinemaState] = useState<{ index: number; seekSec: number }>({
    index: 0,
    seekSec: 0,
  });
  const [qrItem, setQrItem] = useState<PondMediaItem | null>(null);
  const [activeAudioItem, setActiveAudioItem] = useState<PondMediaItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [engineUrl, setEngineUrl] = useState(
    process.env.NEXT_PUBLIC_KOI_ENGINE_URL || ""
  );

  const [isResolving, setIsResolving] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3400);
  }, []);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("koi-theme") as PondTheme | null;
    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    }
    const savedEngine = window.localStorage.getItem("koi-engine-url");
    if (savedEngine) setEngineUrl(savedEngine);

    loadPondItems().then((loaded) => {
      setItems(loaded);
    });

    // Support SearchAction / shareable deep link: /?url=https://...
    const params = new URLSearchParams(window.location.search);
    const sharedUrl = params.get("url")?.trim();
    if (sharedUrl && /^https?:\/\/\S+/i.test(sharedUrl)) {
      setUrlInput(sharedUrl);
    }
  }, []);

  const toggleTheme = () => {
    const next: PondTheme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("koi-theme", next);
    trackEvent("theme_toggled", { theme: next });
  };

  const handleSaveEngineUrl = (nextUrl: string) => {
    setEngineUrl(nextUrl);
    if (nextUrl) window.localStorage.setItem("koi-engine-url", nextUrl);
    else window.localStorage.removeItem("koi-engine-url");
    showToast(nextUrl ? "Custom engine saved locally" : "Reset to browser-only mode");
  };

  const handleLocalFile = async (file: File) => {
    setIsResolving(true);
    setProgress(35);
    setStatusText(`Reading ${file.name}…`);
    try {
      const { thumbnail, durationSec } = await extractVideoPoster(file);
      const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
      const cleanTitle = file.name.replace(/\.[^.]+$/, "");
      setResolvedMedia({
        url: `local://${file.name}`,
        platform: "LOCAL FILE",
        title: cleanTitle,
        author: "on-device",
        tag: file.type.startsWith("audio/") ? "#Audio" : "#Local",
        thumbnail,
        durationSec,
        estimatedBytes: file.size,
        variants: [
          {
            label: `Local ${ext.toUpperCase()}`,
            url: "",
            mime: file.type || "video/mp4",
            ext,
            sizeBytes: file.size,
            isAudioOnly: file.type.startsWith("audio/"),
          },
        ],
        transcript: [],
        localFile: file,
      });
      setView("dial");
      trackEvent("local_file_dropped", { ext });
    } catch {
      showToast("Could not read that media file.");
    } finally {
      setIsResolving(false);
      setProgress(0);
      setStatusText("");
    }
  };

  const handleResolveUrl = async (rawUrl?: string) => {
    const target = (rawUrl ?? urlInput).trim();
    if (!target) {
      urlInputRef.current?.focus();
      return;
    }

    setIsResolving(true);
    setProgress(28);
    setStatusText("Resolving stream…");

    try {
      const res = await fetch("/api/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target, engineUrl: engineUrl || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not resolve that link.");
        return;
      }
      setResolvedMedia(data as ResolvedMedia);
      setView("dial");
      trackEvent("url_resolved", { platform: data.platform || "UNKNOWN" });
    } catch {
      showToast("Network error while resolving link.");
    } finally {
      setIsResolving(false);
      setProgress(0);
      setStatusText("");
    }
  };

  const handlePasteClipboard = async () => {
    if (isResolving || isProcessing) return;
    try {
      const clip = (await navigator.clipboard.readText()).trim();
      if (/^https?:\/\/\S+/i.test(clip)) {
        setUrlInput(clip);
        handleResolveUrl(clip);
        return;
      }
      if (clip) {
        setUrlInput(clip);
        urlInputRef.current?.focus();
        showToast("Clipboard didn't contain a link");
        return;
      }
    } catch {
      // Clipboard denied — focus input cleanly
    }
    urlInputRef.current?.focus();
    showToast("Press Ctrl+V / ⌘V to paste a link");
  };

  const handleCatchFromDeck = async (
    stop: FormatStopKey,
    modifiers: ShareModifiers
  ) => {
    if (!resolvedMedia) return;
    setIsProcessing(true);
    setProgress(8);
    setStatusText("Preparing…");

    try {
      let sourceBlob: Blob | null = resolvedMedia.localFile || null;
      let sourceExt = resolvedMedia.localFile?.name.split(".").pop() || "mp4";
      let directUrl: string | undefined;

      if (!sourceBlob && resolvedMedia.variants.length > 0) {
        const primary = resolvedMedia.variants[0];
        directUrl = primary.url;
        sourceExt = primary.ext || "mp4";
        if (primary.url && !primary.url.endsWith(".m3u8")) {
          setStatusText("Fetching stream…");
          setProgress(15);
          const proxyRes = await fetch(
            `/api/proxy?url=${encodeURIComponent(primary.url)}`
          );
          if (proxyRes.ok) sourceBlob = await proxyRes.blob();
        }
      }

      let finalBlob: Blob | undefined;
      let finalExt = sourceExt;
      let finalMime = sourceBlob?.type || "video/mp4";
      let formatLabel: string = stop;
      let isAudioOnly = stop === "FLAC" || stop === "OPUS";

      if (sourceBlob) {
        const result = await transcodeInBrowser({
          sourceBlob,
          sourceExt,
          durationSec: resolvedMedia.durationSec,
          stop,
          modifiers,
          onProgress: (pct, msg) => {
            setProgress(pct);
            setStatusText(msg);
          },
        });
        finalBlob = result.blob;
        finalExt = result.ext;
        finalMime = result.mime;
        formatLabel = result.formatLabel;
        isAudioOnly = result.isAudioOnly;
      }

      const newItem: PondMediaItem = {
        id: `koi-${Date.now()}`,
        title: resolvedMedia.title,
        author: resolvedMedia.author,
        platform: resolvedMedia.platform,
        tag: resolvedMedia.tag,
        thumbnail: resolvedMedia.thumbnail,
        durationSec: resolvedMedia.durationSec,
        sizeBytes: finalBlob?.size || resolvedMedia.estimatedBytes,
        formatLabel,
        mime: finalMime,
        ext: finalExt,
        sourceUrl: resolvedMedia.url.startsWith("http") ? resolvedMedia.url : undefined,
        directUrl,
        isAudioOnly,
        isDemo: false,
        createdAt: Date.now(),
        transcript: resolvedMedia.transcript || [],
        hasBlob: Boolean(finalBlob),
      };

      await savePondItem(newItem, finalBlob);
      const updated = await loadPondItems();
      setItems(updated);
      if (isAudioOnly) setActiveAudioItem(newItem);

      if (finalBlob) {
        const dlUrl = URL.createObjectURL(finalBlob);
        const a = document.createElement("a");
        a.href = dlUrl;
        a.download = `${newItem.title.replace(/[^a-z0-9-_ ]/gi, "_")}.${finalExt}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(dlUrl), 3500);
      }

      setUrlInput("");
      setView("archive");
      trackEvent("catch_completed", {
        platform: newItem.platform,
        format: formatLabel,
        is_audio: isAudioOnly,
      });
      showToast(`Saved ${newItem.title}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Processing failed");
    } finally {
      setIsProcessing(false);
      setProgress(0);
      setStatusText("");
    }
  };

  const handleOpenCinema = (item: PondMediaItem, startSec = 0) => {
    const idx = Math.max(0, items.findIndex((i) => i.id === item.id));
    setCinemaState({ index: idx, seekSec: startSec });
    setView("cinema");
  };

  const handleDeleteItem = async (id: string) => {
    await deletePondItem(id);
    setItems(await loadPondItems());
    showToast("Removed from Archive");
  };

  const handleAttachTranscript = async (id: string, cues: TranscriptCue[]) => {
    const target = items.find((i) => i.id === id);
    if (!target) return;
    await savePondItem({ ...target, transcript: cues });
    setItems(await loadPondItems());
    showToast(`Indexed ${cues.length} caption cues`);
  };

  const handleClearStorage = async () => {
    await clearAllPondStorage();
    setItems(DEMO_ITEMS);
    setActiveAudioItem(null);
    setSettingsOpen(false);
    showToast("Local storage reset");
  };

  const isPondHome = view === "pond";
  const isDark = theme === "dark";

  return (
    <div
      className={`relative w-screen text-[var(--koi-ink)] ${
        isPondHome ? "h-dvh overflow-hidden" : "min-h-dvh overflow-x-hidden"
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleLocalFile(file);
      }}
    >
      {/* Hidden input kept for Archive/Deck local media picking & silent drag-drop */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,audio/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleLocalFile(f);
          e.target.value = "";
        }}
      />

      {/* Full-Viewport Ambient Koi Pond (Always Alive Underneath) */}
      <FullscreenPondBg
        theme={theme}
        isCatching={isResolving || isProcessing}
        isDragOver={isDragOver}
      />

      {/* Subtle Drag-Over Indication */}
      {isDragOver && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-black/45 backdrop-blur-[2px]">
          <div className="rounded-2xl border border-[var(--koi-accent)] bg-[var(--koi-bg)]/90 px-7 py-5 text-center shadow-2xl">
            <p className="font-editorial text-[28px] leading-none text-[var(--koi-ink)]">
              Release into the pond
            </p>
            <p className="mt-2 text-[12.5px] text-[var(--koi-muted)]">
              Compress locally with FFmpeg.wasm · nothing is uploaded
            </p>
          </div>
        </div>
      )}

      {/* VIEW 1: FULL-SCREEN ZERO-SCROLL AMBIENT POND + MINIMAL SEARCH BAR */}
      {isPondHome && (
        <div className="relative z-10 flex h-dvh w-full flex-col justify-between px-6 py-5 sm:px-10 sm:py-7">
          {/* Whisper-Quiet Top Bar */}
          <header className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setView("pond")}
              className="flex items-center gap-2.5 focus:outline-none"
            >
              <KoiLogo size={26} />
              <span className="font-editorial text-[24px] font-normal italic leading-none tracking-[-0.02em] text-[var(--koi-ink)]">
                koi
              </span>
            </button>

            <nav aria-label="Workspace" className="flex items-center gap-5 sm:gap-7">
              <button
                type="button"
                onClick={() => setView("archive")}
                className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--koi-ink)]/75 transition hover:text-[var(--koi-ink)]"
              >
                Archive
                <span className="font-mono-tabular text-[11px] text-[var(--koi-ink)]/45">
                  {items.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenCinema(items[0], 0)}
                className="hidden text-[13px] font-medium text-[var(--koi-ink)]/75 transition hover:text-[var(--koi-ink)] sm:inline"
              >
                Cinema
              </button>
              <button
                type="button"
                onClick={() => {
                  setQrItem(items[0] || null);
                  setView("qr");
                }}
                className="hidden text-[13px] font-medium text-[var(--koi-ink)]/75 transition hover:text-[var(--koi-ink)] sm:inline"
              >
                QR Pass
              </button>

              <span className="hidden h-3.5 w-px bg-[var(--koi-rim-strong)] sm:inline-block" />

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={isDark ? "Switch to Washi light pond" : "Switch to Obsidian dark pond"}
                  className="rounded-lg p-2 text-[var(--koi-ink)]/70 transition hover:bg-white/10 hover:text-[var(--koi-ink)]"
                >
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Settings and Engine"
                  className="rounded-lg p-2 text-[var(--koi-ink)]/70 transition hover:bg-white/10 hover:text-[var(--koi-ink)]"
                >
                  <Settings className="h-4 w-4" />
                </button>
                <a
                  href="https://github.com/omkarspace/koi/releases/latest"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-1 hidden items-center gap-1.5 rounded-lg border border-[var(--koi-rim-strong)] px-3 py-1.5 text-[12px] font-medium text-[var(--koi-ink)]/85 backdrop-blur-md transition hover:border-[var(--koi-accent)] hover:text-[var(--koi-ink)] md:inline-flex"
                >
                  <Smartphone className="h-3.5 w-3.5 text-[var(--koi-accent)]" />
                  Android
                </a>
              </div>
            </nav>
          </header>

          {/* Centered Minimal Stage Floating Directly Over the Swimming Koi */}
          <main className="mx-auto flex w-full max-w-[630px] flex-col items-center text-center">
            <h1 className="font-editorial text-[42px] font-light leading-[1.07] tracking-[-0.03em] text-[var(--koi-ink)] sm:text-[56px]">
              Save any video or audio.
              <br />
              Keep it{" "}
              <em className="font-normal italic text-[var(--koi-accent)]">still.</em>
            </h1>

            <p className="mt-4 max-w-[490px] text-[14.5px] font-normal leading-[1.65] tracking-[-0.005em] text-[var(--koi-ink)]/68 sm:text-[15px]">
              Open-source video &amp; audio downloader in your browser.
              <br className="hidden sm:inline" /> Save clean clips, Discord &lt;10MB
              exports, 5s GIFs &amp; lossless FLAC.
            </p>

            {/* Minimal Centered Search / Link Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleResolveUrl();
              }}
              className="mt-8 w-full"
            >
              <div
                className={`relative overflow-hidden rounded-2xl border transition-all duration-200 focus-within:border-[var(--koi-accent)]/85 ${
                  isDark
                    ? "border-white/[0.13] bg-[#081114]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_28px_80px_rgba(0,0,0,0.58)] backdrop-blur-2xl"
                    : "border-black/[0.13] bg-[#F8F5EE]/84 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_24px_64px_rgba(16,42,46,0.16)] backdrop-blur-2xl"
                }`}
              >
                <div className="flex items-center gap-2 p-2">
                  <Link2 className="ml-3 h-4 w-4 shrink-0 text-[var(--koi-ink)]/42" />

                  <input
                    ref={urlInputRef}
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="Paste a video or audio link…"
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full bg-transparent px-1.5 py-2.5 text-[14.5px] tracking-[-0.01em] text-[var(--koi-ink)] placeholder:text-[var(--koi-ink)]/42 focus:outline-none"
                  />

                  {!urlInput.trim() && (
                    <button
                      type="button"
                      onClick={handlePasteClipboard}
                      title="Paste link from clipboard"
                      className="hidden shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-medium text-[var(--koi-ink)]/62 transition hover:bg-white/10 hover:text-[var(--koi-ink)] sm:inline-flex"
                    >
                      <ClipboardPaste className="h-3.5 w-3.5" />
                      Paste
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={isResolving}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--koi-accent)] px-5 py-2.5 text-[13.5px] font-medium tracking-[-0.01em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition hover:brightness-110 disabled:opacity-55"
                  >
                    {isResolving ? "Catching…" : "Catch"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                {(isResolving || isProcessing) && (
                  <div className="h-[2px] w-full bg-white/10">
                    <div
                      className="h-full bg-[var(--koi-accent)] transition-all duration-300"
                      style={{ width: `${Math.max(18, progress)}%` }}
                    />
                  </div>
                )}
              </div>
            </form>

            {/* Minimal Context & One-Click Sample */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[12px] tracking-[0.005em] text-[var(--koi-ink)]/52">
              <span>
                {isResolving && statusText
                  ? statusText
                  : "YouTube · X · Reddit · Bluesky · Direct links"}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  const sample =
                    "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";
                  trackEvent("sample_clip_tried");
                  setUrlInput(sample);
                  handleResolveUrl(sample);
                }}
                className="text-[var(--koi-ink)]/78 underline decoration-current/35 underline-offset-4 transition hover:text-[var(--koi-ink)]"
              >
                Try sample clip
              </button>
            </div>

            {/* Semantic no-JS & screen-reader summary (keeps visual pond 100% minimal & zero-scroll) */}
            <section className="sr-only" aria-label="About Koi Web">
              <h2>Free Open-Source Browser Video Downloader and FFmpeg.wasm Toolkit</h2>
              <p>
                Koi Web is a free, MIT-licensed open-source media archiver and client-side
                FFmpeg.wasm toolkit built for fast, ad-free saving and local transcoding.
                Paste links from YouTube, X, Reddit, Bluesky, or direct MP4, WebM, MOV,
                and MP3 URLs — or drag any local video or audio file onto the pond to
                compress clips under 10MB for Discord, generate two-pass 5-second GIFs,
                extract lossless FLAC or compact OPUS audio, and strip EXIF, GPS, and
                encoder metadata locally in your browser with zero uploads and zero login.
                Saved clips and searchable spoken transcripts stay privately in local
                IndexedDB storage, with an optional self-hosted Docker yt-dlp engine and
                a free native Android companion app for 1,000+ sites.
              </p>
            </section>
          </main>

          {/* Minimal Bottom Strip (Zero Scroll, Uncluttered) */}
          <footer className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-[var(--koi-ink)]/50">
            <span>Zero ads · No login · Runs locally in your browser</span>
            <nav aria-label="Resources" className="flex items-center gap-4">
              <Link href="/guide" className="transition hover:text-[var(--koi-ink)]">
                Guide
              </Link>
              <Link href="/faq" className="transition hover:text-[var(--koi-ink)]">
                FAQ
              </Link>
              <Link href="/compare" className="transition hover:text-[var(--koi-ink)]">
                Compare
              </Link>
              <Link href="/about" className="hidden transition hover:text-[var(--koi-ink)] sm:inline">
                About
              </Link>
              <Link href="/privacy" className="hidden transition hover:text-[var(--koi-ink)] sm:inline">
                Privacy
              </Link>
              <Link href="/contact" className="hidden transition hover:text-[var(--koi-ink)] sm:inline">
                Contact
              </Link>
              <a
                href="https://github.com/omkarspace/koi-web"
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-[var(--koi-ink)]"
              >
                MIT
              </a>
            </nav>
          </footer>
        </div>
      )}

      {/* SUB-VIEWS: TRANSLUCENT WORKSPACE OVER THE LIVING POND */}
      {!isPondHome && (
        <div
          className={`relative z-10 flex min-h-dvh flex-col backdrop-blur-2xl ${
            isDark ? "bg-[#0A0E10]/88" : "bg-[#F5F0E8]/90"
          }`}
        >
          {view !== "cinema" && (
            <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--koi-rim)] bg-[var(--koi-bg)]/80 px-5 backdrop-blur-xl sm:px-8">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setView("pond")}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] font-medium text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Pond
                </button>
                <span className="h-3.5 w-px bg-[var(--koi-rim-strong)]" />
                <div className="flex items-center gap-2">
                  <KoiLogo size={20} />
                  <span className="font-editorial text-[20px] leading-none text-[var(--koi-ink)]">
                    koi
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setView("archive")}
                  className={`text-[13px] font-medium transition ${
                    view === "archive"
                      ? "text-[var(--koi-ink)]"
                      : "text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                  }`}
                >
                  Archive ({items.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenCinema(items[0], 0)}
                  className="hidden text-[13px] font-medium text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)] sm:inline"
                >
                  Cinema
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQrItem(items[0] || null);
                    setView("qr");
                  }}
                  className={`hidden text-[13px] font-medium transition sm:inline ${
                    view === "qr"
                      ? "text-[var(--koi-ink)]"
                      : "text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                  }`}
                >
                  QR Pass
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle theme"
                  className="p-1.5 text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                >
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Settings"
                  className="p-1.5 text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                >
                  <Settings className="h-4 w-4" />
                </button>
              </div>
            </header>
          )}

          <main className="flex-1">
            {view === "dial" && resolvedMedia && (
              <RotaryCatchDeck
                media={resolvedMedia}
                onBack={() => setView("pond")}
                onOpenSettings={() => setSettingsOpen(true)}
                onCatch={handleCatchFromDeck}
                onPickLocalFile={() => fileInputRef.current?.click()}
                isProcessing={isProcessing}
                progress={progress}
                statusText={statusText}
              />
            )}

            {view === "archive" && (
              <ArchiveVault
                items={items}
                onOpenCinema={handleOpenCinema}
                onOpenQr={(item) => {
                  setQrItem(item);
                  setView("qr");
                }}
                onSelectAudio={(item) => {
                  setActiveAudioItem(item);
                  showToast(`Loaded "${item.title}"`);
                }}
                onDeleteItem={handleDeleteItem}
                onAttachTranscript={handleAttachTranscript}
                onPickLocalFile={() => fileInputRef.current?.click()}
              />
            )}

            {view === "cinema" && (
              <StillCinema
                items={items}
                initialIndex={cinemaState.index}
                initialSeekSec={cinemaState.seekSec}
                onClose={() => setView("archive")}
                onHandoffAudio={(item) => {
                  setActiveAudioItem(item);
                  setView("archive");
                }}
                onOpenQr={(item) => {
                  setQrItem(item);
                  setView("qr");
                }}
              />
            )}

            {view === "qr" && (
              <CeramicQrPass
                item={qrItem}
                theme={theme}
                onClose={() => setView("pond")}
              />
            )}
          </main>

          {view !== "cinema" && activeAudioItem && (
            <AudioTapePuck item={activeAudioItem} />
          )}
        </div>
      )}

      {/* SETTINGS MODAL */}
      <SettingsModal
        open={settingsOpen}
        theme={theme}
        engineUrl={engineUrl}
        itemCount={items.length}
        onClose={() => setSettingsOpen(false)}
        onToggleTheme={toggleTheme}
        onSaveEngineUrl={handleSaveEngineUrl}
        onClearStorage={handleClearStorage}
      />

      {/* QUIET TOAST */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl border border-[var(--koi-rim-strong)] bg-[var(--koi-surf)]/95 px-4 py-2.5 text-[12.5px] font-medium text-[var(--koi-ink)] shadow-xl backdrop-blur-md">
          {toast}
        </div>
      )}
    </div>
  );
}
