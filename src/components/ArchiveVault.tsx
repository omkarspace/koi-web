"use client";

import React, { useMemo, useRef, useState } from "react";
import { Download, FileText, Music2, Play, QrCode, Search, Trash2, Upload } from "lucide-react";
import type { PondMediaItem } from "@/lib/types";
import { formatBytes, getPondBlobUrl } from "@/lib/storage";
import { formatTime, parseVttOrSrt, searchSpokenMoments } from "@/lib/transcript";

interface ArchiveVaultProps {
  items: PondMediaItem[];
  onOpenCinema: (item: PondMediaItem, startSec?: number) => void;
  onOpenQr: (item: PondMediaItem) => void;
  onSelectAudio: (item: PondMediaItem) => void;
  onDeleteItem: (id: string) => void;
  onAttachTranscript: (id: string, cues: ReturnType<typeof parseVttOrSrt>) => void;
  onPickLocalFile: () => void;
}

export function ArchiveVault({
  items,
  onOpenCinema,
  onOpenQr,
  onSelectAudio,
  onDeleteItem,
  onAttachTranscript,
  onPickLocalFile,
}: ArchiveVaultProps) {
  const [selectedId, setSelectedId] = useState<string>(items[0]?.id || "");
  const [query, setQuery] = useState("");
  const vttInputRef = useRef<HTMLInputElement | null>(null);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) || items[0],
    [items, selectedId]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.title.toLowerCase().includes(q) ||
        it.author.toLowerCase().includes(q) ||
        it.tag.toLowerCase().includes(q) ||
        it.transcript.some((c) => c.text.toLowerCase().includes(q))
    );
  }, [items, query]);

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
    const cues = parseVttOrSrt(await file.text());
    if (cues.length > 0) onAttachTranscript(selectedItem.id, cues);
    e.target.value = "";
  };

  return (
    <div className="flex h-full min-h-[calc(100dvh-64px)] flex-col lg:flex-row">
      {/* Main Library Canvas (MUBI Editorial Poster Grid) */}
      <div className="flex-1 px-6 py-7 sm:px-10">
        {/* Clean Minimal Search & Import Row */}
        <div className="mb-7 flex flex-col gap-3 border-b border-[var(--koi-rim)] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-baseline gap-3">
            <h1 className="font-editorial text-[34px] leading-none text-[var(--koi-ink)]">
              Archive
            </h1>
            <span className="font-mono-tabular text-[12px] text-[var(--koi-muted)]">
              {filteredItems.length} {filteredItems.length === 1 ? "item" : "items"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex w-full items-center gap-2 rounded-lg border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-3 py-2 sm:w-[300px]">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--koi-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter titles or spoken words…"
                className="w-full bg-transparent text-[13px] text-[var(--koi-ink)] placeholder:text-[var(--koi-muted)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-[11px] text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                >
                  ✕
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onPickLocalFile}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-3.5 py-2 text-[12.5px] font-medium text-[var(--koi-ink)] transition hover:border-[var(--koi-rim-strong)]"
            >
              <Upload className="h-3.5 w-3.5 text-[var(--koi-muted)]" />
              Import
            </button>
          </div>
        </div>

        {/* MUBI 3:4 Editorial Poster Grid — Clean Photography, Zero Badge Clutter */}
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => {
            const active = selectedItem?.id === item.id;
            return (
              <div
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                onDoubleClick={() => onOpenCinema(item, 0)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setSelectedId(item.id);
                }}
                className="group cursor-pointer text-left focus:outline-none"
              >
                <div
                  className={`relative aspect-[3/4] w-full overflow-hidden rounded-xl border transition-all duration-200 ${
                    active
                      ? "border-[var(--koi-accent)] ring-1 ring-[var(--koi-accent)]"
                      : "border-[var(--koi-rim)] group-hover:border-[var(--koi-rim-strong)]"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent" />
                  <div className="font-mono-tabular absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[10.5px] text-white/85">
                    <span>{item.formatLabel}</span>
                    <span>{formatTime(item.durationSec)}</span>
                  </div>
                </div>

                <div className="mt-2.5">
                  <div className="font-editorial truncate text-[21px] leading-snug text-[var(--koi-ink)]">
                    {item.title}
                  </div>
                  <div className="font-mono-tabular mt-0.5 flex items-center justify-between text-[11px] text-[var(--koi-muted)]">
                    <span className="truncate">{item.author}</span>
                    <span>{formatBytes(item.sizeBytes)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Hairline Inspector & Spoken Transcript Panel */}
      <aside className="w-full shrink-0 border-t border-[var(--koi-rim)] bg-[var(--koi-rail)] px-6 py-7 lg:w-[350px] lg:border-l lg:border-t-0 xl:w-[380px]">
        {selectedItem && (
          <div className="space-y-6">
            <div>
              <div className="font-mono-tabular text-[11px] text-[var(--koi-muted)]">
                {selectedItem.platform} · {selectedItem.tag}
              </div>
              <h2 className="font-editorial mt-1 text-[30px] leading-[1.08] text-[var(--koi-ink)]">
                {selectedItem.title}
              </h2>
              <div className="font-mono-tabular mt-1.5 text-[11.5px] text-[var(--koi-muted)]">
                {selectedItem.author} · {formatBytes(selectedItem.sizeBytes)} ·{" "}
                {formatTime(selectedItem.durationSec)}
              </div>

              {/* Clean Single-Row Utility Actions */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenCinema(selectedItem, 0)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--koi-accent)] px-3.5 py-2 text-[12.5px] font-medium text-white transition hover:opacity-90"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Play
                </button>
                <button
                  type="button"
                  onClick={() => onSelectAudio(selectedItem)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-3 py-2 text-[12.5px] font-medium text-[var(--koi-ink)] hover:border-[var(--koi-rim-strong)]"
                >
                  <Music2 className="h-3.5 w-3.5 text-[var(--koi-muted)]" />
                  Audio
                </button>
                <button
                  type="button"
                  onClick={() => onOpenQr(selectedItem)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                  title="QR Pass"
                >
                  <QrCode className="h-4 w-4" />
                </button>
                {(selectedItem.hasBlob || selectedItem.directUrl) && (
                  <button
                    type="button"
                    onClick={() => handleDownloadBlob(selectedItem)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                    title="Download file"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => vttInputRef.current?.click()}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                  title="Attach .vtt or .srt transcript"
                >
                  <FileText className="h-4 w-4" />
                </button>
                {!selectedItem.isDemo && (
                  <button
                    type="button"
                    onClick={() => onDeleteItem(selectedItem.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)] hover:text-red-400"
                    title="Delete from Pond"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Spoken Moments / Transcript List */}
            <div className="border-t border-[var(--koi-rim)] pt-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono-tabular text-[11px] uppercase tracking-[0.08em] text-[var(--koi-muted)]">
                  {query ? `Matches for “${query}”` : "Spoken transcript"}
                </span>
                <button
                  type="button"
                  onClick={() => vttInputRef.current?.click()}
                  className="text-[11.5px] font-medium text-[var(--koi-accent)] hover:underline"
                >
                  + .vtt / .srt
                </button>
              </div>

              {query ? (
                <div className="space-y-2">
                  {matches.length === 0 ? (
                    <p className="text-[13px] text-[var(--koi-muted)]">No spoken cues match.</p>
                  ) : (
                    matches.map(({ item, cue }) => (
                      <button
                        key={`${item.id}-${cue.startSec}`}
                        type="button"
                        onClick={() => onOpenCinema(item, cue.startSec)}
                        className="w-full rounded-xl border border-[var(--koi-rim)] bg-[var(--koi-bg)] p-3.5 text-left transition hover:border-[var(--koi-accent)]"
                      >
                        <div className="font-mono-tabular flex items-center justify-between text-[10.5px] text-[var(--koi-muted)]">
                          <span className="truncate">{item.title}</span>
                          <span className="text-[var(--koi-accent)]">{formatTime(cue.startSec)}</span>
                        </div>
                        <p className="font-editorial mt-1.5 text-[18px] italic leading-snug text-[var(--koi-ink)]">
                          “{cue.text}”
                        </p>
                      </button>
                    ))
                  )}
                </div>
              ) : selectedItem.transcript.length === 0 ? (
                <p className="text-[13px] text-[var(--koi-muted)]">
                  No captions indexed for this file yet. Attach a <code>.vtt</code> or <code>.srt</code> file to enable spoken search.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedItem.transcript.map((cue, idx) => (
                    <button
                      key={`${cue.startSec}-${idx}`}
                      type="button"
                      onClick={() => onOpenCinema(selectedItem, cue.startSec)}
                      className="group flex w-full items-start gap-3 rounded-xl border border-transparent px-2.5 py-2 text-left transition hover:border-[var(--koi-rim)] hover:bg-[var(--koi-bg)]"
                    >
                      <span className="font-mono-tabular mt-0.5 shrink-0 text-[11px] font-medium text-[var(--koi-accent)]">
                        {formatTime(cue.startSec)}
                      </span>
                      <span className="font-editorial text-[18px] italic leading-snug text-[var(--koi-ink)]">
                        “{cue.text}”
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </aside>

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
