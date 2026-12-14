import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 25;

const MAX_PROXY_BYTES = 95 * 1024 * 1024; // 95 MB safety ceiling for free serverless tier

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

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  const filename = request.nextUrl.searchParams.get("filename") || "koi-media.mp4";
  const download = request.nextUrl.searchParams.get("download") === "1";

  if (!rawUrl) {
    return NextResponse.json({ error: "Missing url parameter." }, { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(rawUrl);
    if ((target.protocol !== "https:" && target.protocol !== "http:") || isBlockedHost(target.hostname)) {
      return NextResponse.json({ error: "Disallowed URL." }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid URL." }, { status: 400 });
  }

  try {
    const upstream = await fetch(target.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { error: `Upstream returned HTTP ${upstream.status}` },
        { status: 502 }
      );
    }

    const contentLength = Number(upstream.headers.get("content-length") || 0);
    if (contentLength > MAX_PROXY_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 95 MB serverless proxy ceiling. Use direct download or Koi Android." },
        { status: 413 }
      );
    }

    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const headers = new Headers({
      "Content-Type": contentType,
      "Cache-Control": "no-store",
      "Cross-Origin-Resource-Policy": "same-origin",
    });

    if (contentLength > 0) {
      headers.set("Content-Length", String(contentLength));
    }
    if (download) {
      headers.set("Content-Disposition", `attachment; filename="${safeName}"`);
    }

    return new NextResponse(upstream.body, { status: 200, headers });
  } catch {
    return NextResponse.json({ error: "Stream proxy timed out or failed." }, { status: 502 });
  }
}
