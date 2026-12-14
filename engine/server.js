import express from "express";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const app = express();
app.use(express.json({ limit: "256kb" }));

app.use((_req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  next();
});

app.get("/health", (_req, res) => {
  res.json({ ok: true, engine: "koi-yt-dlp-engine" });
});

app.post("/resolve", async (req, res) => {
  const url = String(req.body?.url || "").trim();
  if (!/^https?:\/\//i.test(url)) {
    return res.status(400).json({ error: "Invalid URL" });
  }

  try {
    const { stdout } = await execFileAsync(
      "yt-dlp",
      [
        "--dump-single-json",
        "--no-warnings",
        "--no-playlist",
        "--format",
        "best[ext=mp4]/best",
        url,
      ],
      { timeout: 18000, maxBuffer: 8 * 1024 * 1024 }
    );

    const info = JSON.parse(stdout);
    const directUrl = info.url || info.requested_downloads?.[0]?.url || "";
    const variants = directUrl
      ? [
          {
            label: `${info.height || 1080}p ${(info.ext || "mp4").toUpperCase()}`,
            url: directUrl,
            mime: info.ext === "webm" ? "video/webm" : "video/mp4",
            ext: info.ext || "mp4",
            sizeBytes: info.filesize || info.filesize_approx || undefined,
          },
        ]
      : [];

    return res.json({
      url: info.webpage_url || url,
      platform: String(info.extractor_key || "WEB").toUpperCase(),
      title: info.title || "Resolved Stream",
      author: info.uploader_id || info.uploader || "@creator",
      tag: `#${info.extractor_key || "Stream"}`,
      thumbnail: info.thumbnail || "/posters/ramen.jpg",
      durationSec: Math.round(info.duration || 60),
      estimatedBytes: info.filesize || info.filesize_approx || 18 * 1024 * 1024,
      variants,
      transcript: [],
    });
  } catch (err) {
    return res.status(502).json({
      error: "yt-dlp failed to resolve stream",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
});

const port = Number(process.env.PORT || 7860);
app.listen(port, "0.0.0.0", () => {
  console.log(`Koi Engine listening on http://0.0.0.0:${port}`);
});
