import type { PondMediaItem } from "./types";

const DB_NAME = "koi-pond-db";
const DB_VERSION = 1;
const STORE_ITEMS = "items";
const STORE_BLOBS = "blobs";

export const DEMO_ITEMS: PondMediaItem[] = [
  {
    id: "demo-ramen",
    title: "Crispy Garlic Chili Ramen",
    author: "@kenjikitchen",
    platform: "YOUTUBE",
    tag: "#Recipes",
    thumbnail: "/posters/ramen.jpg",
    durationSec: 504,
    sizeBytes: 9_856_614,
    formatLabel: "DISCORD <10MB",
    mime: "video/mp4",
    ext: "mp4",
    sourceUrl: "https://youtu.be/ramen10m",
    isAudioOnly: false,
    isDemo: true,
    createdAt: Date.now() - 1000 * 60 * 35,
    transcript: [
      {
        startSec: 18,
        endSec: 25,
        text: "Start with cold neutral oil so the sliced garlic crisps evenly without turning bitter.",
      },
      {
        startSec: 102,
        endSec: 110,
        text: "Drop the chili crisp right before the broth hits a simmer.",
      },
      {
        startSec: 224,
        endSec: 232,
        text: "Six-minute ajitama eggs keep the yolk jammy when steeped in tare overnight.",
      },
    ],
  },
  {
    id: "demo-kyoto",
    title: "Kyoto Pontocho at Blue Hour",
    author: "@mubi_stills",
    platform: "VIMEO",
    tag: "#Cinema",
    thumbnail: "/posters/kyoto.jpg",
    durationSec: 214,
    sizeBytes: 42_100_000,
    formatLabel: "4K HDR · MKV",
    mime: "video/mp4",
    ext: "mp4",
    sourceUrl: "https://vimeo.com/kyoto-rain",
    isAudioOnly: false,
    isDemo: true,
    createdAt: Date.now() - 1000 * 60 * 140,
    transcript: [
      {
        startSec: 14,
        endSec: 22,
        text: "Meter for the paper lanterns and let the wet cobblestones fall two stops under.",
      },
      {
        startSec: 84,
        endSec: 92,
        text: "Kodak Vision3 500T holds neon highlights cleanly in rain without clipping.",
      },
    ],
  },
  {
    id: "demo-tape",
    title: "FFmpeg Loudnorm · Analog Tape Master",
    author: "@soundlab",
    platform: "SOUNDCLOUD",
    tag: "#Audio",
    thumbnail: "/posters/audio.jpg",
    durationSec: 368,
    sizeBytes: 31_457_280,
    formatLabel: "FLAC · LOSSLESS",
    mime: "audio/flac",
    ext: "flac",
    sourceUrl: "https://soundcloud.com/soundlab/analog-tape",
    isAudioOnly: true,
    isDemo: true,
    createdAt: Date.now() - 1000 * 60 * 320,
    transcript: [
      {
        startSec: 36,
        endSec: 44,
        text: "Two-pass EBU R128 loudnorm locks every saved podcast to -16 LUFS cleanly.",
      },
      {
        startSec: 148,
        endSec: 156,
        text: "Analog VU needles react to average loudness, not harsh digital peaks.",
      },
    ],
  },
];

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_ITEMS)) {
        db.createObjectStore(STORE_ITEMS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadPondItems(): Promise<PondMediaItem[]> {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_ITEMS, "readonly");
    const store = tx.objectStore(STORE_ITEMS);
    const items = await new Promise<PondMediaItem[]>((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as PondMediaItem[]) || []);
      req.onerror = () => reject(req.error);
    });
    if (items.length === 0) return DEMO_ITEMS;
    return items.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return DEMO_ITEMS;
  }
}

export async function savePondItem(
  item: PondMediaItem,
  blob?: Blob
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([STORE_ITEMS, STORE_BLOBS], "readwrite");
  tx.objectStore(STORE_ITEMS).put({ ...item, hasBlob: Boolean(blob) });
  if (blob) {
    tx.objectStore(STORE_BLOBS).put(blob, item.id);
  }
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPondBlobUrl(id: string): Promise<string | null> {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_BLOBS, "readonly");
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const req = tx.objectStore(STORE_BLOBS).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!blob) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export async function deletePondItem(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([STORE_ITEMS, STORE_BLOBS], "readwrite");
  tx.objectStore(STORE_ITEMS).delete(id);
  tx.objectStore(STORE_BLOBS).delete(id);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllPondStorage(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([STORE_ITEMS, STORE_BLOBS], "readwrite");
  tx.objectStore(STORE_ITEMS).clear();
  tx.objectStore(STORE_BLOBS).clear();
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1000) return `${(mb / 1024).toFixed(2)} GB`;
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
