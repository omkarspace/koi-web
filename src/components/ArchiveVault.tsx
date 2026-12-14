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
  onBackToPond,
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
    <div className="mx-auto flex min-h-dvh w-full max-w-[540px] flex-col justify-between gap-5 px-5 pb-6 pt-5">
      {/* Top Spatial Header */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToPond}
          className="font-mono-tabular rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-3.5 py-2 text-[11px] font-semibold text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)]"
        >
          ↓ POND
        </button>

        <h1 className="font-editorial text-[24px] font-semibold text-[var(--koi-ink)]">
          Archive
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPickLocalFile}
            className="font-mono-tabular inline-flex items-center gap-1 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-3 py-2 text-[11px] font-semibold text-[var(--koi-ink)] transition hover:border-[var(--koi-accent)]/45"
            title="Import local video or audio into Pond"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--koi-accent)]" />
            ADD
          </button>
          {selectedItem && (
            <button
              type="button"
              onClick={() => onOpenQr(selectedItem)}
              className="font-mono-tabular inline-flex items-center gap-1 rounded-full bg-[var(--koi-accent-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--koi-accent)]"
            >
              <QrCode className="h-3.5 w-3.5" />
              BEAM
            </button>
          )}
        </div>
      </div>

      {/* MUBI 3:4 Expanding Editorial Poster Fan */}
      <div className="flex h-[310px] gap-2.5">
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
              style={{ flex: isExpanded ? 3.8 : 0.85 }}
              className="group relative cursor-pointer overflow-hidden rounded-[28px] border border-white/12 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.thumbnail}
                alt={item.title}
                className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ${
                  isExpanded ? "scale-100 brightness-95" : "scale-105 brightness-65 group-hover:brightness-85"
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/10 to-black/90" />

              {isExpanded ? (
                <div className="relative z-10 flex h-full flex-col justify-between p-4 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[10px] font-semibold backdrop-blur-sm">
                      {item.tag}
                    </span>
                    <span className="font-mono-tabular text-[11px] font-semibold drop-shadow">
                      {formatTime(item.durationSec)}
                    </span>
                  </div>

                  <div>
                    <div className="font-editorial text-[22px] leading-[1.12] drop-shadow">
                      {item.title}
                    </div>
                    <div className="font-mono-tabular mt-1 text-[11px] text-white/75">
                      {item.author} · {formatBytes(item.sizeBytes)} · {item.formatLabel}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenCinema(item, 0);
                        }}
                        className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full bg-[#FF5E3A] px-3 py-1.5 text-[10.5px] font-semibold text-white shadow-md transition hover:brightness-110"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        STILL
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectAudio(item);
                        }}
                        className="font-mono-tabular rounded-full border border-white/20 bg-black/50 px-2.5 py-1.5 text-[10.5px] font-semibold text-white backdrop-blur-sm hover:bg-black/70"
                      >
                        ♫ PUCK
                      </button>
                      {(item.hasBlob || item.directUrl) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadBlob(item);
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white hover:bg-black/75"
                          title="Save file to disk"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          vttInputRef.current?.click();
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white hover:bg-black/75"
                        title="Import .vtt or .srt subtitles for spoken search"
                      >
                        <FileText className="h-3.5 w-3.5" />
                      </button>
                      {!item.isDemo && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteItem(item.id);
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white/80 hover:bg-red-500/80 hover:text-white"
                          title="Remove from Pond"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="relative z-10 flex h-full flex-col items-center justify-between py-4">
                  <span className="h-2 w-2 rounded-full bg-white/85 shadow" />
                  <span className="font-mono-tabular -rotate-90 whitespace-nowrap text-[10px] font-semibold tracking-wider text-white/80">
                    {item.tag}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <input
        ref={vttInputRef}
        type="file"
        accept=".vtt,.srt,text/vtt,text/plain"
        className="hidden"
        onChange={handleVttUpload}
      />

      {/* Offline Video Brain — Spoken-Word Transcript Search */}
      <div className="space-y-3">
        <div className="flex items-center gap-2.5 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-4 py-2.5">
          <Search className="h-4 w-4 text-[var(--koi-accent)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search spoken words… (try "chili", "lanterns", "loudnorm")'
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

        <div className="max-h-[190px] space-y-2.5 overflow-y-auto pr-1">
          {matches.length === 0 ? (
            <div className="rounded-[24px] border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-4 text-center text-[12.5px] text-[var(--koi-muted)]">
              No spoken transcript cue matched “{query}”. Attach a <code>.vtt</code>/<code>.srt</code> file using the caption icon on any poster.
            </div>
          ) : (
            matches.slice(0, 4).map(({ item, cue }) => (
              <div
                key={`${item.id}-${cue.startSec}`}
                className="rounded-[24px] border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-4 transition hover:border-[var(--koi-accent)]/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular truncate text-[10px] font-semibold tracking-[0.06em] text-[var(--koi-muted)]">
                    SPOKEN MOMENT · {query ? `“${query.toUpperCase()}”` : item.title.toUpperCase()}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenCinema(item, cue.startSec)}
                    className="font-mono-tabular shrink-0 rounded-full bg-[var(--koi-accent)] px-3 py-1 text-[10.5px] font-semibold text-white transition hover:brightness-110"
                  >
                    JUMP {formatTime(cue.startSec)}
                  </button>
                </div>
                <p className="font-editorial mt-2 text-[17px] italic leading-[1.35] text-[var(--koi-ink)]">
                  “{cue.text}”
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Persistent Spinning-Disc Audio Tape Puck */}
      {activeAudioItem && <AudioTapePuck item={activeAudioItem} />}
    </div>
  );
}
