"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Film,
  Layers,
  Moon,
  Plus,
  QrCode,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
  Upload,
  Waves,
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
import { LivingPondCanvas } from "@/components/LivingPondCanvas";
import { RotaryCatchDeck } from "@/components/RotaryCatchDeck";
import { ArchiveVault } from "@/components/ArchiveVault";
import { StillCinema } from "@/components/StillCinema";
import { CeramicQrPass } from "@/components/CeramicQrPass";
import { SettingsModal } from "@/components/SettingsModal";

const QUICK_SAMPLES = [
  { label: "YouTube Captions Demo", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
  { label: "Direct MP4 (Test FFmpeg)", url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4" },
];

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
  const [activeAudioItem, setActiveAudioItem] = useState<PondMediaItem>(DEMO_ITEMS[2]);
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
  const [clock, setClock] = useState("14:08");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
      const audioCandidate = loaded.find((i) => i.isAudioOnly) || loaded[0];
      if (audioCandidate) setActiveAudioItem(audioCandidate);
    });

    const updateClock = () => {
      const d = new Date();
      setClock(
        `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
      );
    };
    updateClock();
    const timer = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(timer);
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
    showToast(nextUrl ? "Custom Koi Engine saved locally" : "Reset to $0 serverless mode");
  };

  const handleLocalFile = async (file: File) => {
    setIsResolving(true);
    setProgress(35);
    setStatusText(`Inspecting ${file.name}…`);
    try {
      const { thumbnail, durationSec } = await extractVideoPoster(file);
      const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
      const cleanTitle = file.name.replace(/\.[^.]+$/, "");
      const media: ResolvedMedia = {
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
      };
      setResolvedMedia(media);
      setView("dial");
      trackEvent("local_file_dropped", {
        ext,
        sizeMb: Math.round(file.size / (1024 * 1024)),
      });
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
      fileInputRef.current?.click();
      return;
    }

    setIsResolving(true);
    setProgress(28);
    setStatusText("Resolving stream & captions…");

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
      trackEvent("url_resolved", {
        platform: data.platform || "UNKNOWN",
        hasTranscript: Boolean(data.transcript?.length),
      });
    } catch {
      showToast("Network error while resolving link.");
    } finally {
      setIsResolving(false);
      setProgress(0);
      setStatusText("");
    }
  };

  const handleCatchFromDeck = async (
    stop: FormatStopKey,
    modifiers: ShareModifiers
  ) => {
    if (!resolvedMedia) return;
    setIsProcessing(true);
    setProgress(8);
    setStatusText("Preparing stream…");

    try {
      let sourceBlob: Blob | null = resolvedMedia.localFile || null;
      let sourceExt = resolvedMedia.localFile?.name.split(".").pop() || "mp4";
      let directUrl: string | undefined;

      if (!sourceBlob && resolvedMedia.variants.length > 0) {
        const primary = resolvedMedia.variants[0];
        directUrl = primary.url;
        sourceExt = primary.ext || "mp4";

        if (primary.url && !primary.url.endsWith(".m3u8")) {
          setStatusText("Streaming source into browser…");
          setProgress(15);
          const proxyRes = await fetch(
            `/api/proxy?url=${encodeURIComponent(primary.url)}`
          );
          if (proxyRes.ok) {
            sourceBlob = await proxyRes.blob();
          }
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

      trackEvent("media_caught", {
        platform: newItem.platform,
        format: formatLabel,
        inBrowserTranscode: Boolean(finalBlob),
      });

      setUrlInput("");
      setView("archive");
      showToast(
        finalBlob
          ? `Saved ${newItem.title} (${formatLabel}) to Pond & downloads`
          : `Saved ${newItem.title} + ${newItem.transcript.length} transcript cues to Pond`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Processing failed";
      showToast(`FFmpeg / Catch error: ${msg}`);
    } finally {
      setIsProcessing(false);
      setProgress(0);
      setStatusText("");
    }
  };

  const handleOpenCinema = (item: PondMediaItem, startSec = 0) => {
    const idx = Math.max(
      0,
      items.findIndex((i) => i.id === item.id)
    );
    setCinemaState({ index: idx, seekSec: startSec });
    setView("cinema");
  };

  const handleDeleteItem = async (id: string) => {
    await deletePondItem(id);
    const updated = await loadPondItems();
    setItems(updated);
    showToast("Removed from Pond");
  };

  const handleAttachTranscript = async (id: string, cues: TranscriptCue[]) => {
    const target = items.find((i) => i.id === id);
    if (!target) return;
    const updatedItem: PondMediaItem = { ...target, transcript: cues };
    await savePondItem(updatedItem);
    const updated = await loadPondItems();
    setItems(updated);
    showToast(`Indexed ${cues.length} spoken transcript cues locally`);
  };

  const handleClearStorage = async () => {
    await clearAllPondStorage();
    setItems(DEMO_ITEMS);
    setActiveAudioItem(DEMO_ITEMS[2]);
    setSettingsOpen(false);
    showToast("Local Pond storage cleared");
  };

  const ambientClass = theme === "dark" ? "koi-ambient-dark" : "koi-ambient-light";

  return (
    <div
      className={`relative flex min-h-dvh w-full flex-col overflow-x-hidden ${ambientClass}`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleLocalFile(file);
      }}
    >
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

      {/* Full-Width Desktop Studio Navigation Header */}
      <header className="sticky top-0 z-40 w-full border-b border-[var(--koi-rim)] bg-[var(--koi-bg)]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-8">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setView("pond")}
            className="flex items-center gap-2.5 focus:outline-none"
          >
            <KoiLogo size={32} />
            <span className="font-editorial text-[24px] font-semibold leading-none text-[var(--koi-ink)]">
              koi
            </span>
            <span className="font-mono-tabular hidden rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--koi-muted)] xl:inline-block">
              WEB STUDIO · MIT
            </span>
          </button>

          {/* Center Spatial Workspace Switcher */}
          <nav
            aria-label="Koi Workspace"
            className="hidden items-center gap-1 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)]/90 p-1 md:flex"
          >
            <button
              type="button"
              onClick={() => setView("pond")}
              className={`font-mono-tabular inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11.5px] font-semibold transition ${
                view === "pond" || view === "dial"
                  ? "bg-[var(--koi-accent)] text-white shadow-sm"
                  : "text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
              }`}
            >
              <Waves className="h-3.5 w-3.5" />
              LIVING POND
            </button>
            <button
              type="button"
              onClick={() => setView("archive")}
              className={`font-mono-tabular inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11.5px] font-semibold transition ${
                view === "archive"
                  ? "bg-[var(--koi-accent)] text-white shadow-sm"
                  : "text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              ARCHIVE ({items.length})
            </button>
            <button
              type="button"
              onClick={() => handleOpenCinema(items[0], 0)}
              className={`font-mono-tabular inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11.5px] font-semibold transition ${
                view === "cinema"
                  ? "bg-[var(--koi-accent)] text-white shadow-sm"
                  : "text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              STILL CINEMA
            </button>
            <button
              type="button"
              onClick={() => {
                setQrItem(items[0] || null);
                setView("qr");
              }}
              className={`font-mono-tabular inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11.5px] font-semibold transition ${
                view === "qr"
                  ? "bg-[var(--koi-accent)] text-white shadow-sm"
                  : "text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              QR BEAM
            </button>
          </nav>

          {/* Right Studio Utilities */}
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular hidden items-center gap-1.5 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-3 py-1.5 text-[11px] text-[var(--koi-muted)] lg:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--koi-accent)]" />
              {clock}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)]"
              aria-label="Toggle Obsidian Dark and Washi Light theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)]"
              aria-label="Open Pond Settings"
            >
              <Settings className="h-4 w-4" />
            </button>
            <a
              href="https://github.com/omkarspace/koi/releases/latest"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-tabular hidden items-center gap-1.5 rounded-full border border-[var(--koi-accent)]/40 bg-[var(--koi-accent-soft)] px-3.5 py-2 text-[11px] font-semibold text-[var(--koi-accent)] transition hover:bg-[var(--koi-accent)] hover:text-white sm:inline-flex"
            >
              <Smartphone className="h-3.5 w-3.5" />
              ANDROID APK
            </a>
          </div>
        </div>
      </header>

      {/* MAIN WIDESCREEN WORKSPACE */}
      <main className="flex-1">
        {/* VIEW 1: WIDESCREEN LIVING ZEN POND STUDIO */}
        {view === "pond" && (
          <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-center gap-10 px-4 py-8 sm:px-8 lg:min-h-[calc(100dvh-64px)] lg:grid-cols-12 lg:py-10">
            {/* Left 7 Columns: Editorial Hero + Full-Width Command Bar + Capabilities Bento */}
            <div className="flex flex-col justify-center gap-7 lg:col-span-7">
              <div>
                <div className="font-mono-tabular inline-flex items-center gap-2 rounded-full border border-[var(--koi-accent)]/35 bg-[var(--koi-accent-soft)] px-4 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-[var(--koi-accent)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--koi-accent)] shadow-[0_0_10px_#FF5E3A]" />
                  100% IN-BROWSER FFMPEG.WASM · ZERO ADS · ZERO LOGINS
                </div>

                <h1 className="font-editorial mt-5 text-[48px] leading-[1.01] text-[var(--koi-ink)] sm:text-[62px] xl:text-[72px]">
                  Drop a stream.
                  <br />
                  Keep it <em className="text-[var(--koi-accent)]">still.</em>
                </h1>

                <p className="mt-4 max-w-[580px] text-[16px] leading-relaxed text-[var(--koi-muted)] sm:text-[17.5px]">
                  An open-source web media studio powered by local{" "}
                  <strong className="font-semibold text-[var(--koi-ink)]">FFmpeg.wasm</strong> &amp;{" "}
                  <strong className="font-semibold text-[var(--koi-ink)]">IndexedDB</strong>. Catch
                  Reddit, Bluesky, X, YouTube captions or drop any local video to fit{" "}
                  <strong className="font-semibold text-[var(--koi-ink)]">Discord &lt;10MB</strong>,
                  make 5s GIFs, search spoken transcripts, and watch in Still Cinema.
                </p>
              </div>

              {/* Full-Width Command Input + File Drop Action */}
              <div className="space-y-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleResolveUrl();
                  }}
                  className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
                >
                  <div className="flex flex-1 items-center gap-3 rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-surf)]/95 py-2.5 pl-4 pr-2.5 shadow-lg transition focus-within:border-[var(--koi-accent)]/65">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--koi-accent)]" />
                    <input
                      type="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="Paste Reddit, Bluesky, X, YouTube or direct .mp4 URL…"
                      className="font-mono-tabular w-full bg-transparent text-[13px] text-[var(--koi-ink)] placeholder:text-[var(--koi-muted)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isResolving}
                      className="font-mono-tabular shrink-0 rounded-xl bg-[var(--koi-accent)] px-5 py-2.5 text-[11.5px] font-semibold tracking-[0.08em] text-white shadow-md transition hover:brightness-110 disabled:opacity-50"
                    >
                      {isResolving ? "RESOLVING…" : "DIAL FORMATS →"}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="font-mono-tabular inline-flex h-[54px] shrink-0 items-center justify-center gap-2 rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-5 text-[11.5px] font-semibold text-[var(--koi-ink)] shadow-sm transition hover:border-[var(--koi-accent)]/55 hover:text-[var(--koi-accent)]"
                  >
                    <Plus className="h-4 w-4 text-[var(--koi-accent)]" />
                    LOCAL FILE
                  </button>
                </form>

                {/* Quick-Try Interactive Chips */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular text-[10.5px] font-semibold tracking-[0.08em] text-[var(--koi-muted)]">
                    TRY INSTANTLY:
                  </span>
                  {QUICK_SAMPLES.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => {
                        setUrlInput(s.url);
                        handleResolveUrl(s.url);
                      }}
                      className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)]/75 px-3 py-1 text-[11px] font-medium text-[var(--koi-ink)] transition hover:border-[var(--koi-accent)]/50 hover:text-[var(--koi-accent)]"
                    >
                      <Sparkles className="h-3 w-3 text-[var(--koi-accent)]" />
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3-Card Widescreen Bento Feature Strip */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="group rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-surf)]/65 p-4 text-left backdrop-blur-sm transition hover:border-[var(--koi-accent)]/45"
                >
                  <div className="font-mono-tabular text-[10.5px] font-semibold tracking-[0.1em] text-[var(--koi-accent)]">
                    01 / FFMPEG.WASM
                  </div>
                  <div className="mt-1.5 text-[14.5px] font-semibold text-[var(--koi-ink)]">
                    Discord &lt;10MB &amp; 5s GIF
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-[var(--koi-muted)]">
                    Compress, extract FLAC/Opus &amp; strip EXIF right in your browser tab.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setView("archive")}
                  className="group rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-surf)]/65 p-4 text-left backdrop-blur-sm transition hover:border-[var(--koi-accent)]/45"
                >
                  <div className="font-mono-tabular text-[10.5px] font-semibold tracking-[0.1em] text-[var(--koi-accent)]">
                    02 / SPOKEN BRAIN
                  </div>
                  <div className="mt-1.5 text-[14.5px] font-semibold text-[var(--koi-ink)]">
                    Jump to Spoken Words
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-[var(--koi-muted)]">
                    Search indexed <code>.vtt</code>/<code>.srt</code> quotes &amp; seek to the exact second.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenCinema(items[0], 0)}
                  className="group rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-surf)]/65 p-4 text-left backdrop-blur-sm transition hover:border-[var(--koi-accent)]/45"
                >
                  <div className="font-mono-tabular text-[10.5px] font-semibold tracking-[0.1em] text-[var(--koi-accent)]">
                    03 / STILL CINEMA
                  </div>
                  <div className="mt-1.5 text-[14.5px] font-semibold text-[var(--koi-ink)]">
                    Zero-Algorithm Theater
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-[var(--koi-muted)]">
                    Watch only what you saved with synced captions &amp; Ceramic QR handoff.
                  </p>
                </button>
              </div>
            </div>

            {/* Right 5 Columns: Sculptural Living Zen Pond Sanctuary */}
            <div className="lg:col-span-5">
              <div className="relative flex flex-col items-center justify-between overflow-hidden rounded-[38px] border border-[var(--koi-rim)] bg-[var(--koi-surf)]/55 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
                {/* Ambient Concentric Ripples Behind Pond */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-[390px] w-[390px] rounded-full border border-[var(--koi-ink)]/[0.05]" />
                  <div className="absolute h-[490px] w-[490px] rounded-full border border-[var(--koi-ink)]/[0.035]" />
                </div>

                {/* Top Sanctuary Pill */}
                <div className="relative z-10 flex w-full items-center justify-between">
                  <span className="font-mono-tabular inline-flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.1em] text-[var(--koi-muted)]">
                    <Upload className="h-3.5 w-3.5 text-[var(--koi-accent)]" />
                    DRAG &amp; DROP VIDEO HERE
                  </span>
                  <span className="font-mono-tabular rounded-full border border-[var(--koi-rim)] bg-[var(--koi-bg)]/70 px-2.5 py-1 text-[10px] font-semibold text-[var(--koi-muted)]">
                    INDEXEDDB LOCAL
                  </span>
                </div>

                {/* Interactive 380px Living Pond Canvas */}
                <div className="relative z-10 my-4 flex items-center justify-center">
                  <LivingPondCanvas
                    theme={theme}
                    size={380}
                    isOrbiting={isResolving || isProcessing}
                    progress={isResolving ? 48 : progress}
                    isDragOver={isDragOver}
                    onTapPond={() => {
                      if (urlInput.trim()) handleResolveUrl();
                      else fileInputRef.current?.click();
                    }}
                    centerLabel={
                      isProcessing
                        ? `${progress}%`
                        : isResolving
                        ? "CATCH"
                        : isDragOver
                        ? "RELEASE"
                        : "DROP"
                    }
                    centerSublabel={
                      isProcessing || isResolving
                        ? statusText || "orbiting stream…"
                        : urlInput.trim()
                        ? "click pond to dial"
                        : "drop video or click"
                    }
                  />
                </div>

                {/* Bottom Sanctuary Quick Dock */}
                <div className="relative z-10 flex w-full items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setView("archive")}
                    className="font-mono-tabular inline-flex items-center gap-2.5 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-bg)]/85 px-4 py-2.5 text-[11.5px] font-semibold text-[var(--koi-ink)] transition hover:border-[var(--koi-accent)]/50"
                  >
                    <span className="flex -space-x-1.5">
                      {items.slice(0, 3).map((it) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={it.id}
                          src={it.thumbnail}
                          alt=""
                          className="h-5 w-5 rounded-full border border-[var(--koi-bg)] object-cover"
                        />
                      ))}
                    </span>
                    <span>↑ {items.length} IN POND</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenCinema(items[0], 0)}
                    className="font-mono-tabular rounded-full border border-[var(--koi-accent)]/40 bg-[var(--koi-accent-soft)] px-5 py-2.5 text-[11.5px] font-semibold text-[var(--koi-accent)] transition hover:bg-[var(--koi-accent)] hover:text-white"
                  >
                    STILL CINEMA →
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: WIDESCREEN LEICA ROTARY CATCH DECK */}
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

        {/* VIEW 3: WIDESCREEN MUBI ARCHIVE & SPOKEN VIDEO BRAIN */}
        {view === "archive" && (
          <ArchiveVault
            items={items}
            activeAudioItem={activeAudioItem}
            onBackToPond={() => setView("pond")}
            onOpenCinema={handleOpenCinema}
            onOpenQr={(item) => {
              setQrItem(item);
              setView("qr");
            }}
            onSelectAudio={(item) => {
              setActiveAudioItem(item);
              showToast(`Loaded "${item.title}" in Audio Puck`);
            }}
            onDeleteItem={handleDeleteItem}
            onAttachTranscript={handleAttachTranscript}
            onPickLocalFile={() => fileInputRef.current?.click()}
          />
        )}

        {/* VIEW 4: WIDESCREEN STILL CINEMA THEATER */}
        {view === "cinema" && (
          <StillCinema
            items={items}
            initialIndex={cinemaState.index}
            initialSeekSec={cinemaState.seekSec}
            onClose={() => setView("archive")}
            onHandoffAudio={(item) => {
              setActiveAudioItem(item);
              setView("archive");
              showToast(`Playing "${item.title}" in Audio Puck`);
            }}
            onOpenQr={(item) => {
              setQrItem(item);
              setView("qr");
            }}
          />
        )}

        {/* VIEW 5: WIDESCREEN CERAMIC BOARDING-PASS QR HANDOFF */}
        {view === "qr" && (
          <CeramicQrPass
            item={qrItem}
            theme={theme}
            onClose={() => setView("pond")}
          />
        )}
      </main>

      {/* Mobile Compact Bottom Bar (only visible on < md screens) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="sticky bottom-0 z-30 flex items-center justify-around border-t border-[var(--koi-rim)] bg-[var(--koi-bg)]/90 px-3 py-2.5 backdrop-blur-xl md:hidden"
      >
        <button
          type="button"
          onClick={() => setView("pond")}
          className={`font-mono-tabular text-[11px] font-semibold ${
            view === "pond" || view === "dial" ? "text-[var(--koi-accent)]" : "text-[var(--koi-muted)]"
          }`}
        >
          POND
        </button>
        <button
          type="button"
          onClick={() => setView("archive")}
          className={`font-mono-tabular text-[11px] font-semibold ${
            view === "archive" ? "text-[var(--koi-accent)]" : "text-[var(--koi-muted)]"
          }`}
        >
          ARCHIVE ({items.length})
        </button>
        <button
          type="button"
          onClick={() => handleOpenCinema(items[0], 0)}
          className={`font-mono-tabular text-[11px] font-semibold ${
            view === "cinema" ? "text-[var(--koi-accent)]" : "text-[var(--koi-muted)]"
          }`}
        >
          STILL
        </button>
        <button
          type="button"
          onClick={() => {
            setQrItem(items[0] || null);
            setView("qr");
          }}
          className={`font-mono-tabular text-[11px] font-semibold ${
            view === "qr" ? "text-[var(--koi-accent)]" : "text-[var(--koi-muted)]"
          }`}
        >
          QR
        </button>
      </nav>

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

      {/* FLOATING TOAST */}
      {toast && (
        <div className="font-mono-tabular fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[var(--koi-accent)]/45 bg-[#191716]/95 px-5 py-2.5 text-[11.5px] font-medium text-[#F6F1EA] shadow-2xl backdrop-blur-md">
          {toast}
        </div>
      )}
    </div>
  );
}
