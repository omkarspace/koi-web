"use client";

import type { FormatStopKey, ShareModifiers } from "./types";

type FFmpegInstance = import("@ffmpeg/ffmpeg").FFmpeg;

let ffmpegSingleton: FFmpegInstance | null = null;
let ffmpegLoadingPromise: Promise<FFmpegInstance> | null = null;

async function getFFmpeg(onStatus?: (msg: string) => void): Promise<FFmpegInstance> {
  if (ffmpegSingleton) return ffmpegSingleton;
  if (ffmpegLoadingPromise) return ffmpegLoadingPromise;

  ffmpegLoadingPromise = (async () => {
    onStatus?.("Loading local FFmpeg.wasm core (cached in browser)…");
    const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
      import("@ffmpeg/ffmpeg"),
      import("@ffmpeg/util"),
    ]);

    const ffmpeg = new FFmpeg();
    const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";
    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
    });

    ffmpegSingleton = ffmpeg;
    return ffmpeg;
  })();

  try {
    return await ffmpegLoadingPromise;
  } catch (err) {
    ffmpegLoadingPromise = null;
    throw err;
  }
}

export interface TranscodeResult {
  blob: Blob;
  ext: string;
  mime: string;
  formatLabel: string;
  isAudioOnly: boolean;
}

export async function transcodeInBrowser(params: {
  sourceBlob: Blob;
  sourceExt: string;
  durationSec: number;
  stop: FormatStopKey;
  modifiers: ShareModifiers;
  onProgress?: (pct: number, status: string) => void;
}): Promise<TranscodeResult> {
  const { sourceBlob, sourceExt, durationSec, stop, modifiers, onProgress } = params;

  const needsWork =
    stop === "DISCORD" ||
    stop === "FLAC" ||
    stop === "OPUS" ||
    stop === "1080P" ||
    modifiers.discordFit ||
    modifiers.gifLoop ||
    modifiers.cleanExif;

  // Fast zero-overhead passthrough for 4K/Original with no modifiers
  if (!needsWork) {
    onProgress?.(100, "Original stream preserved locally");
    return {
      blob: sourceBlob,
      ext: sourceExt || "mp4",
      mime: sourceBlob.type || "video/mp4",
      formatLabel: "ORIGINAL",
      isAudioOnly: (sourceBlob.type || "").startsWith("audio/"),
    };
  }

  const ffmpeg = await getFFmpeg((status) => onProgress?.(12, status));
  const { fetchFile } = await import("@ffmpeg/util");

  const progressHandler = ({ progress }: { progress: number }) => {
    const pct = Math.min(96, Math.max(18, Math.round(18 + progress * 78)));
    onProgress?.(pct, `FFmpeg on-device · ${pct}%`);
  };
  ffmpeg.on("progress", progressHandler);

  const safeExt = (sourceExt || "mp4").replace(/[^a-z0-9]/gi, "").toLowerCase() || "mp4";
  const inName = `input.${safeExt}`;
  let outName = "output.mp4";
  let outMime = "video/mp4";
  let outExt = "mp4";
  let formatLabel: string = stop;
  let isAudioOnly = false;

  try {
    onProgress?.(16, "Mounting stream into local memory…");
    await ffmpeg.writeFile(inName, await fetchFile(sourceBlob));

    const metaFlags = modifiers.cleanExif ? ["-map_metadata", "-1"] : [];
    const args: string[] = ["-i", inName];

    if (modifiers.gifLoop) {
      outName = "output.gif";
      outMime = "image/gif";
      outExt = "gif";
      formatLabel = "5S LOOP GIF";
      args.push(
        "-t",
        "5",
        "-vf",
        "fps=14,scale=480:-1:flags=lanczos",
        ...metaFlags,
        outName
      );
    } else if (stop === "FLAC") {
      outName = "output.flac";
      outMime = "audio/flac";
      outExt = "flac";
      formatLabel = "FLAC · LOSSLESS";
      isAudioOnly = true;
      args.push("-vn", "-c:a", "flac", ...metaFlags, outName);
    } else if (stop === "OPUS") {
      outName = "output.webm";
      outMime = "audio/webm";
      outExt = "webm";
      formatLabel = "OPUS · 160K";
      isAudioOnly = true;
      args.push("-vn", "-c:a", "libopus", "-b:a", "160k", ...metaFlags, outName);
    } else if (stop === "DISCORD" || modifiers.discordFit) {
      outName = "output.mp4";
      outMime = "video/mp4";
      outExt = "mp4";
      formatLabel = "DISCORD <10MB";
      const safeDur = Math.max(4, durationSec || 30);
      // Target ~8.8 MB total to safely clear Discord's 10MB cap
      const totalKbps = Math.floor((8.8 * 8192) / safeDur);
      const audioKbps = totalKbps > 320 ? 96 : 64;
      const videoKbps = Math.max(180, Math.min(2800, totalKbps - audioKbps));
      args.push(
        "-vf",
        "scale='min(1280,iw)':-2",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-b:v",
        `${videoKbps}k`,
        "-maxrate",
        `${Math.round(videoKbps * 1.2)}k`,
        "-bufsize",
        `${videoKbps * 2}k`,
        "-c:a",
        "aac",
        "-b:a",
        `${audioKbps}k`,
        "-movflags",
        "+faststart",
        ...metaFlags,
        outName
      );
    } else if (stop === "1080P") {
      outName = "output.mp4";
      outMime = "video/mp4";
      outExt = "mp4";
      formatLabel = "1080P · MP4";
      args.push(
        "-vf",
        "scale='min(1920,iw)':-2",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "23",
        "-c:a",
        "aac",
        "-b:a",
        "160k",
        "-movflags",
        "+faststart",
        ...metaFlags,
        outName
      );
    } else {
      // Clean EXIF copy-only
      outName = `output.${safeExt}`;
      outExt = safeExt;
      outMime = sourceBlob.type || "video/mp4";
      formatLabel = "CLEAN · NO EXIF";
      args.push("-c", "copy", ...metaFlags, outName);
    }

    onProgress?.(22, `Encoding ${formatLabel} on-device…`);
    await ffmpeg.exec(args);
    const data = await ffmpeg.readFile(outName);
    const bytes =
      data instanceof Uint8Array
        ? new Uint8Array(data)
        : new TextEncoder().encode(String(data));
    const blob = new Blob([bytes.buffer], { type: outMime });
    onProgress?.(100, "Saved cleanly into Pond");
    return { blob, ext: outExt, mime: outMime, formatLabel, isAudioOnly };
  } finally {
    ffmpeg.off("progress", progressHandler);
    try {
      await ffmpeg.deleteFile(inName);
    } catch {
      // ignore cleanup error
    }
    try {
      await ffmpeg.deleteFile(outName);
    } catch {
      // ignore cleanup error
    }
  }
}

export async function extractVideoPoster(file: Blob): Promise<{
  thumbnail: string;
  durationSec: number;
}> {
  if (typeof window === "undefined") {
    return { thumbnail: "/posters/ramen.jpg", durationSec: 30 };
  }

  if ((file.type || "").startsWith("audio/")) {
    return new Promise((resolve) => {
      const audio = document.createElement("audio");
      const url = URL.createObjectURL(file);
      audio.preload = "metadata";
      audio.src = url;
      audio.onloadedmetadata = () => {
        const dur = Number.isFinite(audio.duration) ? Math.round(audio.duration) : 60;
        URL.revokeObjectURL(url);
        resolve({ thumbnail: "/posters/audio.jpg", durationSec: dur });
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({ thumbnail: "/posters/audio.jpg", durationSec: 60 });
      };
    });
  }

  return new Promise((resolve) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.src = url;

    const fallback = () => {
      URL.revokeObjectURL(url);
      resolve({ thumbnail: "/posters/ramen.jpg", durationSec: 30 });
    };

    video.onloadedmetadata = () => {
      const dur = Number.isFinite(video.duration) ? Math.round(video.duration) : 30;
      video.currentTime = Math.min(1.2, Math.max(0.1, dur * 0.15));
    };

    video.onseeked = () => {
      try {
        const canvas = document.createElement("canvas");
        const w = 480;
        const ratio = video.videoHeight && video.videoWidth ? video.videoHeight / video.videoWidth : 1.33;
        canvas.width = w;
        canvas.height = Math.round(w * Math.min(1.5, Math.max(0.56, ratio)));
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const thumbnail = canvas.toDataURL("image/jpeg", 0.82);
          const dur = Number.isFinite(video.duration) ? Math.round(video.duration) : 30;
          URL.revokeObjectURL(url);
          resolve({ thumbnail, durationSec: dur });
          return;
        }
      } catch {
        // fallback below
      }
      fallback();
    };

    video.onerror = fallback;
  });
}
