export type PondTheme = "dark" | "light";

export type SpatialView = "pond" | "dial" | "archive" | "cinema" | "qr";

export type FormatStopKey = "4K" | "1080P" | "DISCORD" | "FLAC" | "OPUS";

export interface FormatStop {
  key: FormatStopKey;
  label: string;
  subtitle: string;
  estMultiplier: number; // relative to source size
  ext: string;
  mime: string;
  isAudioOnly: boolean;
}

export const FORMAT_STOPS: FormatStop[] = [
  {
    key: "4K",
    label: "4K",
    subtitle: "Original · Source Passthrough",
    estMultiplier: 1.0,
    ext: "mp4",
    mime: "video/mp4",
    isAudioOnly: false,
  },
  {
    key: "1080P",
    label: "1080P",
    subtitle: "H.264 · Universal MP4",
    estMultiplier: 0.62,
    ext: "mp4",
    mime: "video/mp4",
    isAudioOnly: false,
  },
  {
    key: "DISCORD",
    label: "DISCORD",
    subtitle: "FFmpeg 2-Pass · <10MB Fit",
    estMultiplier: 0.28,
    ext: "mp4",
    mime: "video/mp4",
    isAudioOnly: false,
  },
  {
    key: "FLAC",
    label: "FLAC",
    subtitle: "Lossless · Studio Audio",
    estMultiplier: 0.34,
    ext: "flac",
    mime: "audio/flac",
    isAudioOnly: true,
  },
  {
    key: "OPUS",
    label: "OPUS",
    subtitle: "160 kbps · Tiny Audio",
    estMultiplier: 0.12,
    ext: "webm",
    mime: "audio/webm",
    isAudioOnly: true,
  },
];

export interface ShareModifiers {
  discordFit: boolean;
  gifLoop: boolean;
  cleanExif: boolean;
}

export interface TranscriptCue {
  startSec: number;
  endSec: number;
  text: string;
}

export interface ResolvedVariant {
  label: string;
  url: string;
  mime: string;
  ext: string;
  sizeBytes?: number;
  isAudioOnly?: boolean;
}

export interface ResolvedMedia {
  url: string;
  platform: string;
  title: string;
  author: string;
  tag: string;
  thumbnail: string;
  durationSec: number;
  estimatedBytes: number;
  variants: ResolvedVariant[];
  galleryUrls?: string[];
  transcript: TranscriptCue[];
  requiresEngine?: boolean;
  engineHint?: string;
  localFile?: File;
}

export interface PondMediaItem {
  id: string;
  title: string;
  author: string;
  platform: string;
  tag: string;
  thumbnail: string;
  durationSec: number;
  sizeBytes: number;
  formatLabel: string;
  mime: string;
  ext: string;
  sourceUrl?: string;
  directUrl?: string;
  isAudioOnly: boolean;
  isDemo?: boolean;
  createdAt: number;
  transcript: TranscriptCue[];
  hasBlob?: boolean;
}

export interface TranscriptMatch {
  item: PondMediaItem;
  cue: TranscriptCue;
}
