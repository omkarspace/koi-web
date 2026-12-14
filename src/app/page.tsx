"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Moon, Plus, QrCode, Settings, Sun, Upload } from "lucide-react";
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

  // Hydrate theme, custom engine URL, IndexedDB Pond items & live clock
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
      trackEvent("local_file_dropped", { ext, sizeMb: Math.round(file.size / (1024 * 1024)) });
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
      // Tapping pond with empty URL opens local file picker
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

      // Fetch remote stream through CORS-safe proxy if available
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

      // Trigger immediate browser file download when we produced a real blob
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
    <main
      className={`relative min-h-dvh w-full overflow-x-hidden ${ambientClass}`}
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
      {/* Hidden local video/audio file picker */}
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

      {/* VIEW 1: LIVING ZEN POND (Zero-Tab Spatial Home) */}
      {view === "pond" && (
        <div className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col justify-between px-6 pb-7 pt-6">
          {/* Top Brand & Utility Bar */}
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <KoiLogo size={30} />
              <span className="font-editorial text-[23px] font-semibold leading-none text-[var(--koi-ink)]">
                koi
              </span>
              <span className="font-mono-tabular hidden rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--koi-muted)] sm:inline-block">
                WEB · $0 ON-DEVICE
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono-tabular hidden items-center gap-1.5 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-3 py-1.5 text-[11px] text-[var(--koi-muted)] sm:inline-flex">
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
                onClick={() => {
                  setQrItem(items[0] || null);
                  setView("qr");
                }}
                className="font-mono-tabular inline-flex items-center gap-1 rounded-full bg-[var(--koi-accent-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--koi-accent)] transition hover:brightness-110"
              >
                <QrCode className="h-3.5 w-3.5" />
                QR
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)]"
                aria-label="Open Pond Settings"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Editorial Headline + Link Drop Capsule */}
          <section className="mt-6">
            <h1 className="font-editorial text-[42px] leading-[1.04] text-[var(--koi-ink)] sm:text-[50px]">
              Drop a stream.
              <br />
              Keep it <em className="text-[var(--koi-accent)]">still.</em>
            </h1>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleResolveUrl();
              }}
              className="mt-5 flex items-center gap-2"
            >
              <div className="flex flex-1 items-center gap-2.5 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] py-2 pl-4 pr-2 shadow-sm transition focus-within:border-[var(--koi-accent)]/60">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--koi-accent)]" />
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Paste Reddit, Bluesky, X, YouTube or media URL…"
                  className="font-mono-tabular w-full bg-transparent text-[12.5px] text-[var(--koi-ink)] placeholder:text-[var(--koi-muted)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isResolving}
                  className="font-mono-tabular shrink-0 rounded-full bg-[var(--koi-accent-soft)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--koi-accent)] transition hover:bg-[var(--koi-accent)] hover:text-white disabled:opacity-50"
                >
                  {isResolving ? "…" : "DIAL →"}
                </button>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-ink)] transition hover:border-[var(--koi-accent)]/50 hover:text-[var(--koi-accent)]"
                title="Drop or pick a local video/audio file for FFmpeg.wasm"
                aria-label="Pick local video or audio file"
              >
                <Plus className="h-5 w-5" />
              </button>
            </form>
          </section>

          {/* Centerpiece Living Zen Pond Canvas */}
          <section className="my-4 flex flex-col items-center justify-center">
            <LivingPondCanvas
              theme={theme}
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
                  ? "tap pond to dial"
                  : "tap or drop video file"
              }
            />

            <div className="font-mono-tabular mt-2 inline-flex items-center gap-2 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)]/80 px-3.5 py-1.5 text-[11px] text-[var(--koi-muted)]">
              <Upload className="h-3 w-3 text-[var(--koi-accent)]" />
              <span>
                FFmpeg.wasm Discord &lt;10MB · Spoken Search · 0 Ads · 0 Login
              </span>
            </div>
          </section>

          {/* Zero-Tab Spatial Bottom Triggers */}
          <footer className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setView("archive")}
              className="font-mono-tabular inline-flex items-center gap-2.5 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-4 py-2.5 text-[11.5px] font-semibold text-[var(--koi-ink)] transition hover:border-[var(--koi-accent)]/45"
            >
              <span className="flex -space-x-1.5">
                {items.slice(0, 3).map((it) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={it.id}
                    src={it.thumbnail}
                    alt=""
                    className="h-4 w-4 rounded-full border border-[var(--koi-bg)] object-cover"
                  />
                ))}
              </span>
              <span>↑ {items.length} IN POND</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenCinema(items[0], 0)}
              className="font-mono-tabular rounded-full border border-[var(--koi-accent)]/35 bg-[var(--koi-accent-soft)] px-5 py-2.5 text-[11.5px] font-semibold text-[var(--koi-accent)] transition hover:bg-[var(--koi-accent)] hover:text-white"
            >
              STILL →
            </button>
          </footer>
        </div>
      )}

      {/* VIEW 2: LEICA ROTARY CATCH DECK */}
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

      {/* VIEW 3: MUBI 3:4 ARCHIVE & OFFLINE VIDEO BRAIN */}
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

      {/* VIEW 4: ZERO-CHROME STILL CINEMA */}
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

      {/* VIEW 5: CERAMIC BOARDING-PASS QR COASTER */}
      {view === "qr" && (
        <CeramicQrPass
          item={qrItem}
          theme={theme}
          onClose={() => setView("pond")}
        />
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

      {/* FLOATING TOAST */}
      {toast && (
        <div className="font-mono-tabular fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[var(--koi-accent)]/45 bg-[#191716]/95 px-5 py-2.5 text-[11.5px] font-medium text-[#F6F1EA] shadow-2xl backdrop-blur-md">
          {toast}
        </div>
      )}
    </main>
  );
}
