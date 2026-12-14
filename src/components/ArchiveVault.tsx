"use client";

import React, { useMemo, useRef, useState } from "react";
import { Download, FileText, Play, QrCode, Search, Trash2, Upload } from "lucide-react";
import type { PondMediaItem } from "@/lib/types";
import { formatBytes, getPondBlobUrl } from "@/lib/storage";
import { formatTime, parseVttOrSrt, searchSpokenMoments } from "@/lib/transcript";
import { AudioTapePuck } from "./AudioTapePuck";

interface ArchiveVaultProps {
  items: PondMediaItem[];
  activeAudioItem: PondMediaItem;
  onBackToPond: () => void;
  onOpenCinema: (item: PondMediaItem, startSec?: number) => void;
  onOpenQr: (item: PondMediaItem) => void;
  onSelectAudio: (item: PondMediaItem) => void;
  onDeleteItem: (id: string) => void;
  onAttachTranscript: (id: string, cues: ReturnType<typeof parseVttOrSrt>) => void;
  onPickLocalFile: () => void;
}

export function ArchiveVault({
  items,
  activeAudioItem,
  onOpenCinema,
  onOpenQr,
  onSelectAudio,
  onDeleteItem,
  onAttachTranscript,
  onPickLocalFile,
}: ArchiveVaultProps) {
  const [expandedId, setExpandedId] = useState<string>(items[0]?.id || "");
  const [query, setQuery] = useState("");
  const vttInputRef = useRef<HTMLInputElement | null>(null);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === expandedId) || items[0],
    [items, expandedId]
  );

  const matches = useMemo(() => searchSpokenMoments(items, query), [items, query]);

  const handleDownloadBlob = async (item: PondMediaItem) => {
    if (item.hasBlob) {
      const url = await getPondBlobUrl(item.id);
      if (!url) return;
      const a = document.createElement("a");
      a.href = url;
      a.download = `${item.title.replace(/[^a-z0-9-_ ]/gi, "_")}.${item.ext || "mp4"}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      return;
    }
    if (item.directUrl) {
      window.open(
        `/api/proxy?url=${encodeURIComponent(item.directUrl)}&download=1&filename=${encodeURIComponent(
          `${item.title}.${item.ext || "mp4"}`
        )}`,
        "_blank"
      );
    }
  };

  const handleVttUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedItem) return;
    const text = await file.text();
    const cues = parseVttOrSrt(text);
    if (cues.length > 0) {
      onAttachTranscript(selectedItem.id, cues);
    }
    e.target.value = "";
  };

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-8 lg:py-8">
      {/* Studio Toolbar Header */}
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="font-mono-tabular text-[11px] font-semibold tracking-[0.14em] text-[var(--koi-accent)]">
            OFFLINE VIDEO BRAIN · LOCAL INDEXEDDB VAULT
          </div>
          <h1 className="font-editorial mt-1 text-[38px] leading-tight text-[var(--koi-ink)] sm:text-[44px]">
            MUBI Archive &amp; <em className="text-[var(--koi-accent)]">Spoken Search</em>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex min-w-[260px] flex-1 items-center gap-2.5 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-4 py-2.5 md:w-[360px] md:flex-none">
            <Search className="h-4 w-4 shrink-0 text-[var(--koi-accent)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Search spoken words… ("chili", "lanterns")'
              className="w-full bg-transparent text-[13px] text-[var(--koi-ink)] placeholder:text-[var(--koi-muted)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="font-mono-tabular text-[11px] text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
              >
                ✕
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onPickLocalFile}
            className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-4 py-2.5 text-[11.5px] font-semibold text-[var(--koi-ink)] transition hover:border-[var(--koi-accent)]/50"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--koi-accent)]" />
            IMPORT MEDIA
          </button>

          {selectedItem && (
            <button
              type="button"
              onClick={() => onOpenQr(selectedItem)}
              className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full bg-[var(--koi-accent-soft)] px-4 py-2.5 text-[11.5px] font-semibold text-[var(--koi-accent)] transition hover:bg-[var(--koi-accent)] hover:text-white"
            >
              <QrCode className="h-3.5 w-3.5" />
              BEAM QR
            </button>
          )}
        </div>
      </div>

      {/* Widescreen 12-Column Split Studio */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left: Expanding MUBI 3:4 Editorial Poster Fan */}
        <div className="lg:col-span-7">
          <div className="flex h-[360px] gap-3 sm:h-[460px] lg:h-[520px]">
            {items.slice(0, 5).map((item) => {
              const isExpanded = selectedItem?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setExpandedId(item.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setExpandedId(item.id);
                  }}
                  style={{ flex: isExpanded ? 4.2 : 0.9 }}
                  className="group relative cursor-pointer overflow-hidden rounded-[30px] border border-white/12 shadow-xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ${
                      isExpanded
                        ? "scale-100 brightness-95"
                        : "scale-105 brightness-60 group-hover:brightness-85"
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/10 to-black/92" />

                  {isExpanded ? (
                    <div className="relative z-10 flex h-full flex-col justify-between p-6 text-white">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[10.5px] font-semibold backdrop-blur-sm">
                          {item.tag} · {item.platform}
                        </span>
                        <span className="font-mono-tabular rounded-full bg-black/50 px-3 py-1 text-[11px] font-semibold backdrop-blur-sm">
                          {formatTime(item.durationSec)}
                        </span>
                      </div>

                      <div>
                        <div className="font-editorial text-[28px] leading-[1.1] drop-shadow sm:text-[32px]">
                          {item.title}
                        </div>
                        <div className="font-mono-tabular mt-1.5 text-[12px] text-white/80">
                          {item.author} · {formatBytes(item.sizeBytes)} · {item.formatLabel}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCinema(item, 0);
                            }}
                            className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full bg-[#FF5E3A] px-4 py-2 text-[11px] font-semibold text-white shadow-lg transition hover:brightness-110"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            WATCH IN STILL CINEMA
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectAudio(item);
                            }}
                            className="font-mono-tabular rounded-full border border-white/20 bg-black/55 px-3.5 py-2 text-[11px] font-semibold text-white backdrop-blur-sm hover:bg-black/75"
                          >
                            ♫ AUDIO PUCK
                          </button>
                          {(item.hasBlob || item.directUrl) && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDownloadBlob(item);
                              }}
                              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white hover:bg-black/80"
                              title="Save file to disk"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              vttInputRef.current?.click();
                            }}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white hover:bg-black/80"
                            title="Attach .vtt or .srt subtitles for spoken search"
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                          {!item.isDemo && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteItem(item.id);
                              }}
                              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white/80 hover:bg-red-500/80 hover:text-white"
                              title="Remove from Pond"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="relative z-10 flex h-full flex-col items-center justify-between py-5">
                      <span className="h-2.5 w-2.5 rounded-full bg-white/85 shadow" />
                      <span className="font-mono-tabular -rotate-90 whitespace-nowrap text-[11px] font-semibold tracking-wider text-white/85">
                        {item.tag}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Spoken-Word Transcript Brain + Persistent Spinning-Disc Audio Puck */}
        <div className="flex flex-col justify-between gap-5 lg:col-span-5">
          <div className="flex-1 rounded-[30px] border border-[var(--koi-rim)] bg-[var(--koi-surf)]/70 p-5 backdrop-blur-md">
            <div className="mb-3.5 flex items-center justify-between">
              <span className="font-mono-tabular text-[11px] font-semibold tracking-[0.1em] text-[var(--koi-muted)]">
                SPOKEN MOMENTS · {matches.length} INDEXED
              </span>
              <button
                type="button"
                onClick={() => vttInputRef.current?.click()}
                className="font-mono-tabular text-[10.5px] font-semibold text-[var(--koi-accent)] hover:underline"
              >
                + ATTACH .VTT / .SRT
              </button>
            </div>

            <div className="max-h-[340px] space-y-3 overflow-y-auto pr-1">
              {matches.length === 0 ? (
                <div className="rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-bg)]/60 p-6 text-center text-[13px] text-[var(--koi-muted)]">
                  No spoken transcript cue matched “{query}”. Attach a <code>.vtt</code>/<code>.srt</code> file to any poster to index it locally.
                </div>
              ) : (
                matches.map(({ item, cue }) => (
                  <div
                    key={`${item.id}-${cue.startSec}`}
                    className="rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-bg)]/75 p-4 transition hover:border-[var(--koi-accent)]/45"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular truncate text-[10.5px] font-semibold tracking-[0.06em] text-[var(--koi-muted)]">
                        {item.title.toUpperCase()}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenCinema(item, cue.startSec)}
                        className="font-mono-tabular shrink-0 rounded-full bg-[var(--koi-accent)] px-3 py-1 text-[10.5px] font-semibold text-white transition hover:brightness-110"
                      >
                        JUMP {formatTime(cue.startSec)}
                      </button>
                    </div>
                    <p className="font-editorial mt-2 text-[18px] italic leading-[1.36] text-[var(--koi-ink)]">
                      “{cue.text}”
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {activeAudioItem && <AudioTapePuck item={activeAudioItem} />}
        </div>
      </div>

      <input
        ref={vttInputRef}
        type="file"
        accept=".vtt,.srt,text/vtt,text/plain"
        className="hidden"
        onChange={handleVttUpload}
      />
    </div>
  );
}
