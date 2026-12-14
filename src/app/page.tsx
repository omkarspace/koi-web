"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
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
import { LivingPondCanvas } from "@/components/LivingPondCanvas";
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
      const audioCandidate = loaded.find((i) => i.isAudioOnly) || loaded[0];
      if (audioCandidate) setActiveAudioItem(audioCandidate);
    });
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

  const handleTapPond = async () => {
    if (isResolving || isProcessing) return;
    if (urlInput.trim()) {
      handleResolveUrl();
      return;
    }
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
        showToast("Clipboard didn't contain a valid link");
        return;
      }
    } catch {
      // Clipboard permission declined or unavailable — fall back cleanly to focusing the URL bar
    }
    urlInputRef.current?.focus();
    showToast("Paste a link to catch");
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
    setActiveAudioItem(DEMO_ITEMS[2]);
    setSettingsOpen(false);
    showToast("Local storage reset");
  };

  const stageClass = theme === "dark" ? "koi-stage-dark" : "koi-stage-light";

  const navItems: Array<{ key: SpatialView; label: string; count?: number }> = [
    { key: "pond", label: "Pond" },
    { key: "archive", label: "Archive", count: items.length },
    { key: "cinema", label: "Still Cinema" },
    { key: "qr", label: "QR Pass" },
  ];

  return (
    <div
      className="flex min-h-dvh w-full bg-[var(--koi-bg)] text-[var(--koi-ink)]"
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

      {/* Quiet Desktop Left Rail (232px — Arc / Linear / MUBI restraint) */}
      <aside className="hidden w-[232px] shrink-0 flex-col justify-between border-r border-[var(--koi-rim)] bg-[var(--koi-rail)] px-4 py-5 md:flex">
        <div className="space-y-8">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView("pond")}
            className="flex items-center gap-2.5 px-2 focus:outline-none"
          >
            <KoiLogo size={26} />
            <span className="font-editorial text-[26px] leading-none text-[var(--koi-ink)]">
              koi
            </span>
          </button>

          {/* Primary Navigation — Pure Typography + 5px Coral Dot */}
          <nav aria-label="Workspace" className="space-y-0.5">
            {navItems.map((nav) => {
              const active =
                view === nav.key || (nav.key === "pond" && view === "dial");
              return (
                <button
                  key={nav.key}
                  type="button"
                  onClick={() => {
                    if (nav.key === "cinema") handleOpenCinema(items[0], 0);
                    else if (nav.key === "qr") {
                      setQrItem(items[0] || null);
                      setView("qr");
                    } else setView(nav.key);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13.5px] transition ${
                    active
                      ? "bg-[var(--koi-surf)] font-medium text-[var(--koi-ink)]"
                      : "text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition-opacity ${
                        active ? "bg-[var(--koi-accent)] opacity-100" : "opacity-0"
                      }`}
                    />
                    {nav.label}
                  </span>
                  {typeof nav.count === "number" && (
                    <span className="font-mono-tabular text-[11px] text-[var(--koi-muted)]">
                      {nav.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Live Recent Items in Pond (Real Utility, Zero Fluff) */}
          <div className="space-y-2 border-t border-[var(--koi-rim)] pt-5">
            <div className="font-mono-tabular px-2.5 text-[10px] uppercase tracking-[0.1em] text-[var(--koi-faint)]">
              In Pond
            </div>
            <div className="space-y-1">
              {items.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenCinema(item, 0)}
                  className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition hover:bg-[var(--koi-surf)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.thumbnail}
                    alt=""
                    className="h-7 w-7 shrink-0 rounded-md object-cover opacity-85 group-hover:opacity-100"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] text-[var(--koi-ink)]">
                      {item.title}
                    </div>
                    <div className="font-mono-tabular truncate text-[10px] text-[var(--koi-muted)]">
                      {item.formatLabel}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Quiet Bottom Utility Footer */}
        <div className="space-y-1 border-t border-[var(--koi-rim)] pt-4">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)]"
          >
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {theme === "dark" ? "Washi light" : "Obsidian dark"}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)]"
          >
            <Settings className="h-3.5 w-3.5" />
            Settings &amp; Engine
          </button>
          <a
            href="https://github.com/omkarspace/koi/releases/latest"
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] text-[var(--koi-muted)] transition hover:text-[var(--koi-accent)]"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Android APK
          </a>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className={`flex min-h-dvh flex-1 flex-col ${stageClass}`}>
        {/* Mobile-Only Minimal Header */}
        <header className="flex h-14 items-center justify-between border-b border-[var(--koi-rim)] px-4 md:hidden">
          <button
            type="button"
            onClick={() => setView("pond")}
            className="flex items-center gap-2"
          >
            <KoiLogo size={24} />
            <span className="font-editorial text-[22px] leading-none">koi</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 text-[var(--koi-muted)]"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="p-2 text-[var(--koi-muted)]"
              aria-label="Settings"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Active View Stage */}
        <main className="flex-1">
          {/* VIEW 1: OPEN BORDERLESS LIVING POND STAGE (Zero Cards, Zero Marketing Fluff) */}
          {view === "pond" && (
            <div className="mx-auto flex min-h-[calc(100dvh-56px)] w-full max-w-[680px] flex-col items-center justify-center px-6 py-10">
              {/* Calm Understated Title */}
              <h1 className="font-editorial text-center text-[38px] leading-none text-[var(--koi-ink)] sm:text-[44px]">
                Drop a stream. Keep it{" "}
                <em className="text-[var(--koi-accent)]">still.</em>
              </h1>

              {/* Borderless Sculptural Living Zen Pond floating directly on the open canvas */}
              <div className="my-7 flex items-center justify-center">
                <LivingPondCanvas
                  theme={theme}
                  size={348}
                  isOrbiting={isResolving || isProcessing}
                  progress={isResolving ? 48 : progress}
                  isDragOver={isDragOver}
                  onTapPond={handleTapPond}
                  centerLabel={
                    isProcessing
                      ? `${progress}%`
                      : isResolving
                      ? "Catching"
                      : isDragOver
                      ? "Release"
                      : "Drop"
                  }
                  centerSublabel={
                    isProcessing || isResolving
                      ? statusText || "working locally…"
                      : isDragOver
                      ? "drop local media"
                      : urlInput.trim()
                      ? "click to catch"
                      : "paste a link"
                  }
                />
              </div>

              {/* Single Razor-Clean Spotlight / Cobalt Command Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleResolveUrl();
                }}
                className="w-full"
              >
                <div className="flex items-center gap-2 rounded-xl border border-[var(--koi-rim-strong)] bg-[var(--koi-surf)] p-1.5 transition focus-within:border-[var(--koi-accent)]">
                  <input
                    ref={urlInputRef}
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="Paste a link…"
                    className="font-mono-tabular w-full bg-transparent px-3 py-2 text-[13px] text-[var(--koi-ink)] placeholder:text-[var(--koi-muted)] focus:outline-none"
                  />

                  <button
                    type="submit"
                    disabled={isResolving}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--koi-accent)] px-4 py-2 text-[12.5px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                  >
                    {isResolving ? "…" : "Catch"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>

              {/* Quiet Single-Line Hardware Footer Note (Zero Pills, Zero Cards) */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[12px] text-[var(--koi-muted)]">
                <span>Local FFmpeg.wasm (Discord &lt;10MB · 5s GIF · FLAC)</span>
                <span className="text-[var(--koi-faint)]">·</span>
                <button
                  type="button"
                  onClick={() => {
                    const sample =
                      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";
                    setUrlInput(sample);
                    handleResolveUrl(sample);
                  }}
                  className="underline decoration-[var(--koi-rim-strong)] underline-offset-4 transition hover:text-[var(--koi-ink)]"
                >
                  Try sample clip
                </button>
                <span className="text-[var(--koi-faint)]">·</span>
                <span>Zero ads, zero login</span>
              </div>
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

          {/* VIEW 3: MUBI EDITORIAL ARCHIVE + SPOKEN TRANSCRIPT INSPECTOR */}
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

          {/* VIEW 4: DARKROOM STILL CINEMA */}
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

          {/* VIEW 5: CERAMIC BOARDING-PASS QR */}
          {view === "qr" && (
            <CeramicQrPass
              item={qrItem}
              theme={theme}
              onClose={() => setView("pond")}
            />
          )}
        </main>

        {/* Quiet Persistent Audio Dock (Desktop & Tablet) */}
        {view !== "cinema" && activeAudioItem && (
          <AudioTapePuck item={activeAudioItem} />
        )}

        {/* Mobile Bottom Bar */}
        <nav className="sticky bottom-0 z-30 flex items-center justify-around border-t border-[var(--koi-rim)] bg-[var(--koi-bg)]/95 px-2 py-2.5 backdrop-blur-md md:hidden">
          {navItems.map((nav) => {
            const active =
              view === nav.key || (nav.key === "pond" && view === "dial");
            return (
              <button
                key={nav.key}
                type="button"
                onClick={() => {
                  if (nav.key === "cinema") handleOpenCinema(items[0], 0);
                  else if (nav.key === "qr") {
                    setQrItem(items[0] || null);
                    setView("qr");
                  } else setView(nav.key);
                }}
                className={`text-[12px] font-medium ${
                  active ? "text-[var(--koi-accent)]" : "text-[var(--koi-muted)]"
                }`}
              >
                {nav.label}
              </button>
            );
          })}
        </nav>
      </div>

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
        <div className="fixed bottom-16 right-6 z-50 rounded-lg border border-[var(--koi-rim-strong)] bg-[var(--koi-surf)] px-4 py-2.5 text-[12.5px] font-medium text-[var(--koi-ink)] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
