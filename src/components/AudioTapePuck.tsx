"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import type { PondMediaItem } from "@/lib/types";
import { getPondBlobUrl } from "@/lib/storage";

interface AudioTapePuckProps {
  item: PondMediaItem;
  onClose?: () => void;
}

const BARS = [0.4, 0.9, 0.6, 1, 0.5, 0.85, 0.45, 0.75, 0.6, 0.95, 0.5, 0.7, 0.85, 0.55];
const SPEEDS = [1, 1.25, 1.5, 2];

export function AudioTapePuck({ item }: AudioTapePuckProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0.45);
  const [speedIdx, setSpeedIdx] = useState(0);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    (async () => {
      if (item.hasBlob) {
        const url = await getPondBlobUrl(item.id);
        if (active && url) {
          createdUrl = url;
          setBlobUrl(url);
        }
      } else if (item.directUrl) {
        setBlobUrl(item.directUrl);
      } else {
        setBlobUrl(null);
      }
    })();
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [item.id, item.hasBlob, item.directUrl]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (el && blobUrl) {
      if (isPlaying) {
        el.pause();
        setIsPlaying(false);
      } else {
        try {
          await el.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      }
    } else {
      // Visual demo toggle when no audio binary attached yet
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
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEEDS[next];
    }
  };

  return (
    <div className="flex items-center gap-3 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf-2)] px-3 py-2.5 shadow-lg">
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

      {/* Spinning Ceramic Disc */}
      <div
        className={`relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-[var(--koi-accent)] ${
          isPlaying ? "animate-disc-spin" : ""
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.thumbnail}
          alt={item.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-[13px] rounded-full border border-white/30 bg-[var(--koi-bg)]" />
      </div>

      {/* Track + Waveform */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[12.5px] font-semibold text-[var(--koi-ink)]">
            {item.title}
          </span>
          <button
            type="button"
            onClick={cycleSpeed}
            className="font-mono-tabular shrink-0 rounded-full border border-[var(--koi-rim)] px-2 py-0.5 text-[10px] font-semibold text-[var(--koi-accent)]"
          >
            {SPEEDS[speedIdx]}×
          </button>
        </div>
        <div className="mt-1.5 flex h-3.5 items-center gap-[3px]">
          {BARS.map((h, i) => {
            const lit = i / BARS.length <= progress;
            return (
              <span
                key={i}
                className="w-[3px] rounded-full transition-colors"
                style={{
                  height: `${Math.round(h * 13)}px`,
                  background: lit ? "var(--koi-accent)" : "var(--koi-muted)",
                  opacity: lit ? 1 : 0.35,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Skip + Play/Pause */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => seekBy(-15)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)]"
          aria-label="Rewind 15 seconds"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => seekBy(15)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)]"
          aria-label="Forward 15 seconds"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={togglePlay}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--koi-accent)] text-white shadow-md transition hover:brightness-105"
          aria-label={isPlaying ? "Pause audio" : "Play audio"}
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
