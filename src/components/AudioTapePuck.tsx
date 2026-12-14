"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import type { PondMediaItem } from "@/lib/types";
import { getPondBlobUrl } from "@/lib/storage";

const SPEEDS = [1, 1.25, 1.5, 2];

export function AudioTapePuck({ item }: { item: PondMediaItem }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0.38);
  const [speedIdx, setSpeedIdx] = useState(0);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    (async () => {
      if (item.hasBlob) {
        const url = await getPondBlobUrl(item.id);
        if (active && url) { createdUrl = url; setBlobUrl(url); }
      } else if (item.directUrl) {
        setBlobUrl(item.directUrl);
      } else {
        setBlobUrl(null);
      }
    })();
    return () => { active = false; if (createdUrl) URL.revokeObjectURL(createdUrl); };
  }, [item.id, item.hasBlob, item.directUrl]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (el && blobUrl) {
      if (isPlaying) { el.pause(); setIsPlaying(false); }
      else { try { await el.play(); setIsPlaying(true); } catch { setIsPlaying(false); } }
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const seekBy = (delta: number) => {
    const el = audioRef.current;
    if (el && blobUrl && Number.isFinite(el.duration)) {
      el.currentTime = Math.max(0, Math.min(el.duration, el.currentTime + delta));
    } else {
      setProgress((p) => Math.max(0.05, Math.min(0.98, p + (delta > 0 ? 0.1 : -0.1))));
    }
  };

  const cycleSpeed = () => {
    const next = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(next);
    if (audioRef.current) audioRef.current.playbackRate = SPEEDS[next];
  };

  return (
    <div className="flex h-14 items-center justify-between gap-4 border-t border-[var(--koi-rim)] bg-[var(--koi-rail)] px-5">
      {blobUrl && (
        <audio
          ref={audioRef}
          src={blobUrl}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (el.duration > 0) setProgress(el.currentTime / el.duration);
          }}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      {/* Left: Spinning Disc + Track */}
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[var(--koi-accent)] ${
            isPlaying ? "animate-disc-spin" : ""
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.thumbnail} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-[9px] rounded-full bg-[var(--koi-bg)]" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-[12.5px] font-medium text-[var(--koi-ink)]">
            {item.title}
          </div>
          <div className="font-mono-tabular truncate text-[10.5px] text-[var(--koi-muted)]">
            {item.author} · {item.formatLabel}
          </div>
        </div>
      </div>

      {/* Center: Hairline Progress Bar */}
      <div className="hidden max-w-[340px] flex-1 items-center gap-3 md:flex">
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-[var(--koi-rim-strong)]">
          <div
            className="h-full bg-[var(--koi-accent)] transition-all duration-150"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>

      {/* Right: Controls */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={cycleSpeed}
          className="font-mono-tabular rounded px-2 py-1 text-[11px] text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
        >
          {SPEEDS[speedIdx]}×
        </button>
        <button
          type="button"
          onClick={() => seekBy(-15)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
          aria-label="Back 15s"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={togglePlay}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--koi-ink)] text-[var(--koi-bg)] transition hover:opacity-85"
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => seekBy(15)}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
          aria-label="Forward 15s"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
