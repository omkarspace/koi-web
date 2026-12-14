import { NextRequest, NextResponse } from "next/server";
import type { ResolvedMedia, ResolvedVariant, TranscriptCue } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 25;

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === "localhost" ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h.endsWith(".local") ||
    h.endsWith(".internal")
  ) {
    return true;
  }
  if (/^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(h)) {
    return true;
  }
  return false;
}

function parseSafeUrl(raw: string): URL | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (isBlockedHost(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

async function fetchJson<T>(url: string, headers?: Record<string, string>): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...headers },
      signal: AbortSignal.timeout(9000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function resolveWithCustomEngine(
  engineUrl: string,
  targetUrl: string
): Promise<ResolvedMedia | null> {
  const safeEngine = parseSafeUrl(engineUrl);
  if (!safeEngine) return null;

  const base = safeEngine.toString().replace(/\/+$/, "");

  // 1) Try Koi Engine native endpoint (/resolve)
  try {
    const res = await fetch(`${base}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ url: targetUrl }),
      signal: AbortSignal.timeout(14000),
    });
    if (res.ok) {
      const data = (await res.json()) as ResolvedMedia;
      if (data && data.title && Array.isArray(data.variants)) {
        return data;
      }
    }
  } catch {
    // Fall through to Cobalt-compatible POST /
  }

  // 2) Try Cobalt-compatible API (POST /)
  try {
    const res = await fetch(`${base}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ url: targetUrl, videoQuality: "1080" }),
      signal: AbortSignal.timeout(14000),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        status?: string;
        url?: string;
        filename?: string;
        picker?: Array<{ url?: string; type?: string }>;
      };
      if (data.url) {
        return {
          url: targetUrl,
          platform: "ENGINE",
          title: data.filename?.replace(/\.[^.]+$/, "") || "Resolved Stream",
          author: safeEngine.hostname,
          tag: "#Engine",
          thumbnail: "/posters/ramen.jpg",
          durationSec: 60,
          estimatedBytes: 18 * 1024 * 1024,
          variants: [
            {
              label: "Direct Stream",
              url: data.url,
              mime: "video/mp4",
              ext: "mp4",
            },
          ],
          transcript: [],
        };
      }
      if (Array.isArray(data.picker) && data.picker.length > 0) {
        const urls = data.picker.map((p) => p.url).filter((x): x is string => Boolean(x));
        if (urls.length > 0) {
          return {
            url: targetUrl,
            platform: "ENGINE",
            title: "Multi-Slide Gallery",
            author: safeEngine.hostname,
            tag: "#Gallery",
            thumbnail: urls[0],
            durationSec: 30,
            estimatedBytes: 12 * 1024 * 1024,
            variants: [
              { label: "Lead Media", url: urls[0], mime: "video/mp4", ext: "mp4" },
            ],
            galleryUrls: urls,
            transcript: [],
          };
        }
      }
    }
  } catch {
    // Fall back to built-in serverless extractors
  }

  return null;
}

async function resolveDirectMedia(u: URL): Promise<ResolvedMedia | null> {
  const pathLower = u.pathname.toLowerCase();
  const match = pathLower.match(/\.(mp4|webm|mkv|mov|mp3|flac|wav|m4a|ogg|gif|jpg|jpeg|png|webp)$/);
  if (!match) return null;
  const ext = match[1];
  const isAudio = ["mp3", "flac", "wav", "m4a", "ogg"].includes(ext);
  const isImage = ["gif", "jpg", "jpeg", "png", "webp"].includes(ext);
  const mimeMap: Record<string, string> = {
    mp4: "video/mp4",
    webm: "video/webm",
    mkv: "video/x-matroska",
    mov: "video/quicktime",
    mp3: "audio/mpeg",
    flac: "audio/flac",
    wav: "audio/wav",
    m4a: "audio/mp4",
    ogg: "audio/ogg",
    gif: "image/gif",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  };
  let sizeBytes = 12 * 1024 * 1024;
  try {
    const head = await fetch(u.toString(), {
      method: "HEAD",
      signal: AbortSignal.timeout(5000),
    });
    const cl = Number(head.headers.get("content-length") || 0);
    if (cl > 0) sizeBytes = cl;
  } catch {
    // keep default estimate
  }
  const filename = decodeURIComponent(u.pathname.split("/").pop() || "direct-media");
  return {
    url: u.toString(),
    platform: "DIRECT",
    title: filename.replace(/\.[^.]+$/, ""),
    author: u.hostname,
    tag: isAudio ? "#Audio" : isImage ? "#Stills" : "#Direct",
    thumbnail: isImage ? u.toString() : isAudio ? "/posters/audio.jpg" : "/posters/ramen.jpg",
    durationSec: 45,
    estimatedBytes: sizeBytes,
    variants: [
      {
        label: `Direct ${ext.toUpperCase()}`,
        url: u.toString(),
        mime: mimeMap[ext] || "application/octet-stream",
        ext,
        sizeBytes,
        isAudioOnly: isAudio,
      },
    ],
    transcript: [],
  };
}

async function resolveReddit(u: URL): Promise<ResolvedMedia | null> {
  if (!/(^|\.)reddit\.com$|(^|\.)redd\.it$/i.test(u.hostname)) return null;
  let canonical = u.toString();
  if (/redd\.it$/i.test(u.hostname) || canonical.includes("/s/")) {
    try {
      const resp = await fetch(canonical, {
        redirect: "follow",
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(7000),
      });
      canonical = resp.url;
    } catch {
      // keep original
    }
  }
  const cleanUrl = canonical.split("?")[0].replace(/\/$/, "");
  const jsonUrl = `${cleanUrl}.json?raw_json=1`;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await fetchJson<any>(jsonUrl);
  const post = data?.[0]?.data?.children?.[0]?.data;
  if (!post) return null;

  const variants: ResolvedVariant[] = [];
  const galleryUrls: string[] = [];

  const rv = post.secure_media?.reddit_video || post.media?.reddit_video;
  if (rv?.fallback_url) {
    variants.push({
      label: `${rv.height || 720}p MP4`,
      url: rv.fallback_url,
      mime: "video/mp4",
      ext: "mp4",
    });
  }

  if (post.is_gallery && post.media_metadata) {
    for (const key of Object.keys(post.media_metadata)) {
      const item = post.media_metadata[key];
      const src = item?.s?.u || item?.s?.gif || item?.s?.mp4;
      if (src) galleryUrls.push(String(src).replace(/&amp;/g, "&"));
    }
  }

  if (variants.length === 0 && typeof post.url_overridden_by_dest === "string") {
    const dest = post.url_overridden_by_dest;
    if (/\.(mp4|gif|jpg|jpeg|png|webp)$/i.test(dest)) {
      variants.push({
        label: "Source Media",
        url: dest,
        mime: dest.endsWith(".mp4") ? "video/mp4" : "image/jpeg",
        ext: dest.split(".").pop() || "jpg",
      });
    }
  }

  const thumb =
    galleryUrls[0] ||
    post.preview?.images?.[0]?.source?.url?.replace(/&amp;/g, "&") ||
    (typeof post.thumbnail === "string" && post.thumbnail.startsWith("http")
      ? post.thumbnail
      : "/posters/kyoto.jpg");

  return {
    url: canonical,
    platform: "REDDIT",
    title: post.title || "Reddit Post",
    author: `u/${post.author || "reddit"}`,
    tag: `#${post.subreddit || "Reddit"}`,
    thumbnail: thumb,
    durationSec: rv?.duration || 30,
    estimatedBytes: 14 * 1024 * 1024,
    variants:
      variants.length > 0
        ? variants
        : galleryUrls.map((g, idx) => ({
            label: `Slide ${idx + 1}`,
            url: g,
            mime: "image/jpeg",
            ext: "jpg",
          })),
    galleryUrls: galleryUrls.length > 0 ? galleryUrls : undefined,
    transcript: [],
  };
}

async function resolveBluesky(u: URL): Promise<ResolvedMedia | null> {
  if (!/(^|\.)bsky\.app$/i.test(u.hostname)) return null;
  const m = u.pathname.match(/\/profile\/([^/]+)\/post\/([^/]+)/);
  if (!m) return null;
  const [, handle, rkey] = m;
  const atUri = `at://${handle}/app.bsky.feed.post/${rkey}`;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await fetchJson<any>(
    `https://public.api.bsky.app/xrpc/app.bsky.feed.getPostThread?uri=${encodeURIComponent(atUri)}&depth=0`
  );
  const post = data?.thread?.post;
  if (!post) return null;

  const variants: ResolvedVariant[] = [];
  const galleryUrls: string[] = [];
  const embed = post.embed;

  if (embed?.images && Array.isArray(embed.images)) {
    for (const img of embed.images) {
      if (img.fullsize) {
        galleryUrls.push(img.fullsize);
        variants.push({
          label: `Photo ${galleryUrls.length}`,
          url: img.fullsize,
          mime: "image/jpeg",
          ext: "jpg",
        });
      }
    }
  }
  if (embed?.playlist) {
    variants.unshift({
      label: "HLS Video",
      url: embed.playlist,
      mime: "application/vnd.apple.mpegurl",
      ext: "m3u8",
    });
  }

  return {
    url: u.toString(),
    platform: "BLUESKY",
    title: (post.record?.text || "Bluesky Post").slice(0, 84),
    author: `@${post.author?.handle || handle}`,
    tag: "#Bluesky",
    thumbnail: embed?.thumbnail || galleryUrls[0] || "/posters/kyoto.jpg",
    durationSec: 25,
    estimatedBytes: 8 * 1024 * 1024,
    variants,
    galleryUrls: galleryUrls.length > 0 ? galleryUrls : undefined,
    transcript: [],
  };
}

async function resolveTwitter(u: URL): Promise<ResolvedMedia | null> {
  if (!/(^|\.)(x|twitter)\.com$/i.test(u.hostname)) return null;
  const m = u.pathname.match(/\/([^/]+)\/status\/(\d+)/);
  if (!m) return null;
  const [, user, id] = m;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await fetchJson<any>(`https://api.vxtwitter.com/${user}/status/${id}`);
  if (!data) return null;

  const variants: ResolvedVariant[] = [];
  const galleryUrls: string[] = [];
  const mediaList = Array.isArray(data.media_extended) ? data.media_extended : [];

  for (const item of mediaList) {
    if (!item?.url) continue;
    if (item.type === "video" || item.type === "gif") {
      variants.push({
        label: item.type === "gif" ? "Loop MP4" : "HD MP4",
        url: item.url,
        mime: "video/mp4",
        ext: "mp4",
      });
    } else {
      galleryUrls.push(item.url);
      variants.push({
        label: `Photo ${galleryUrls.length}`,
        url: item.url,
        mime: "image/jpeg",
        ext: "jpg",
      });
    }
  }

  return {
    url: u.toString(),
    platform: "X / TWITTER",
    title: (data.text || "X Post").replace(/https:\/\/t\.co\/\S+/g, "").trim().slice(0, 88) || "X Post",
    author: `@${data.user_screen_name || user}`,
    tag: "#X",
    thumbnail: mediaList[0]?.thumbnail_url || galleryUrls[0] || "/posters/ramen.jpg",
    durationSec: Math.round((mediaList[0]?.duration_millis || 25000) / 1000),
    estimatedBytes: 11 * 1024 * 1024,
    variants,
    galleryUrls: galleryUrls.length > 0 ? galleryUrls : undefined,
    transcript: [],
  };
}

function extractYouTubeId(u: URL): string | null {
  if (/youtu\.be$/i.test(u.hostname)) {
    return u.pathname.replace(/^\//, "").split("/")[0] || null;
  }
  if (/youtube\.com$/i.test(u.hostname)) {
    const v = u.searchParams.get("v");
    if (v) return v;
    const m = u.pathname.match(/\/(shorts|embed|live)\/([^/?]+)/);
    if (m) return m[2];
  }
  return null;
}

async function fetchYouTubeCaptions(videoId: string): Promise<TranscriptCue[]> {
  try {
    const pageRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "en-US,en;q=0.9" },
      signal: AbortSignal.timeout(7000),
      cache: "no-store",
    });
    if (!pageRes.ok) return [];
    const html = await pageRes.text();
    const match = html.match(/"captionTracks":(\[[\s\S]*?\])/);
    if (!match) return [];
    const tracks = JSON.parse(match[1]) as Array<{ baseUrl?: string; languageCode?: string }>;
    const enTrack = tracks.find((t) => t.languageCode?.startsWith("en")) || tracks[0];
    if (!enTrack?.baseUrl) return [];

    const capRes = await fetch(`${enTrack.baseUrl}&fmt=json3`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(6000),
    });
    if (!capRes.ok) return [];
    const json = (await capRes.json()) as {
      events?: Array<{ tStartMs?: number; dDurationMs?: number; segs?: Array<{ utf8?: string }> }>;
    };
    const cues: TranscriptCue[] = [];
    for (const ev of json.events || []) {
      if (!ev.segs || typeof ev.tStartMs !== "number") continue;
      const text = ev.segs
        .map((s) => s.utf8 || "")
        .join("")
        .replace(/\s+/g, " ")
        .trim();
      if (!text || text === "\n") continue;
      const startSec = Math.round(ev.tStartMs / 1000);
      const endSec = Math.round((ev.tStartMs + (ev.dDurationMs || 3500)) / 1000);
      cues.push({ startSec, endSec, text });
      if (cues.length >= 120) break;
    }
    return cues;
  } catch {
    return [];
  }
}

async function resolveYouTube(u: URL): Promise<ResolvedMedia | null> {
  const id = extractYouTubeId(u);
  if (!id) return null;

  const [oembed, transcript] = await Promise.all([
    fetchJson<{ title?: string; author_name?: string; thumbnail_url?: string }>(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`
    ),
    fetchYouTubeCaptions(id),
  ]);

  return {
    url: `https://www.youtube.com/watch?v=${id}`,
    platform: "YOUTUBE",
    title: oembed?.title || `YouTube Video (${id})`,
    author: oembed?.author_name ? `@${oembed.author_name.replace(/\s+/g, "")}` : "@youtube",
    tag: "#YouTube",
    thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    durationSec: 240,
    estimatedBytes: 24 * 1024 * 1024,
    variants: [],
    transcript,
    requiresEngine: true,
    engineHint:
      "YouTube metadata & timed captions were extracted at $0 cost! To download the raw YouTube video bytes on the web, connect a free Docker Koi Engine (see /engine in repo) in Settings — or open this link in Koi Android.",
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { url?: string; engineUrl?: string };
    const safeUrl = body?.url ? parseSafeUrl(body.url) : null;
    if (!safeUrl) {
      return NextResponse.json(
        { error: "Please enter a valid public http(s) URL." },
        { status: 400 }
      );
    }

    const configuredEngine =
      body.engineUrl?.trim() || process.env.KOI_ENGINE_URL?.trim() || "";
    if (configuredEngine) {
      const engineResult = await resolveWithCustomEngine(configuredEngine, safeUrl.toString());
      if (engineResult) {
        return NextResponse.json(engineResult);
      }
    }

    const resolvers = [
      resolveDirectMedia,
      resolveReddit,
      resolveBluesky,
      resolveTwitter,
      resolveYouTube,
    ];

    for (const resolver of resolvers) {
      const result = await resolver(safeUrl);
      if (result) {
        return NextResponse.json(result);
      }
    }

    return NextResponse.json<ResolvedMedia>({
      url: safeUrl.toString(),
      platform: safeUrl.hostname.replace(/^www\./, "").toUpperCase(),
      title: `Media from ${safeUrl.hostname.replace(/^www\./, "")}`,
      author: safeUrl.hostname,
      tag: "#Web",
      thumbnail: "/posters/kyoto.jpg",
      durationSec: 60,
      estimatedBytes: 16 * 1024 * 1024,
      variants: [],
      transcript: [],
      requiresEngine: true,
      engineHint:
        "This site requires yt-dlp extraction. Connect a free self-hosted Koi Engine (Render / Hugging Face Spaces / local Docker) in Settings, drop a local video onto the Pond for FFmpeg.wasm processing, or use Koi Android for 1,000+ sites 100% on-device.",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not resolve that URL. Check the link and try again." },
      { status: 500 }
    );
  }
}
