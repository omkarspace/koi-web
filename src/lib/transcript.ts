import type { PondMediaItem, TranscriptCue, TranscriptMatch } from "./types";

function parseTimestamp(raw: string): number {
  const clean = raw.trim().replace(",", ".");
  const parts = clean.split(":").map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return parts[0] || 0;
}

export function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function parseVttOrSrt(raw: string): TranscriptCue[] {
  const cues: TranscriptCue[] = [];
  const normalized = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const blocks = normalized.split(/\n{2,}/);

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    const timeIdx = lines.findIndex((l) => l.includes("-->"));
    if (timeIdx === -1) continue;

    const [startRaw, endRawPart] = lines[timeIdx].split("-->");
    const endRaw = (endRawPart || "").trim().split(/\s+/)[0];
    const startSec = parseTimestamp(startRaw);
    const endSec = parseTimestamp(endRaw) || startSec + 3;

    const text = lines
      .slice(timeIdx + 1)
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, " ")
      .trim();

    if (text.length > 0) {
      cues.push({ startSec, endSec, text });
    }
  }
  return cues;
}

export function searchSpokenMoments(
  items: PondMediaItem[],
  query: string
): TranscriptMatch[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    // Surface one signature spoken moment from each indexed item
    return items
      .filter((item) => item.transcript.length > 0)
      .map((item) => ({
        item,
        cue: item.transcript[Math.min(1, item.transcript.length - 1)],
      }));
  }

  const matches: TranscriptMatch[] = [];
  for (const item of items) {
    for (const cue of item.transcript) {
      if (cue.text.toLowerCase().includes(q)) {
        matches.push({ item, cue });
        break;
      }
    }
  }
  return matches;
}

export function activeCueAt(
  cues: TranscriptCue[],
  currentTimeSec: number
): TranscriptCue | null {
  for (const cue of cues) {
    if (currentTimeSec >= cue.startSec && currentTimeSec <= cue.endSec + 0.35) {
      return cue;
    }
  }
  return null;
}
