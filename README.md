# Koi Web — Drop a stream. Keep it still.

Free, MIT open-source, **$0/month browser-first** web companion to **[Koi Android](https://github.com/omkarspace/koi)** — built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, and **client-side FFmpeg.wasm**.

## What Works at $0 Cost on Vercel / Netlify Free Tier

- **Living Zen Pond Spatial UX:** Zero bottom tab bar, 60fps HTML5 Canvas pond with twin equal-size Origami Koi, Yin-Yang Orbit progress wake, Obsidian Pond Dark & Washi Ceramic Light themes.
- **On-Device FFmpeg.wasm Share-Ready Studio:** Drop any local video/audio file (or fetched clip) into the Pond to transcode 100% inside your browser:
  - `✦ Discord <10MB` (auto-bitrate MP4 fit)
  - `◈ 5s Loop GIF` (palette-filtered GIF)
  - `◉ Clean Strip` (`-map_metadata -1` EXIF/GPS scrub)
  - `FLAC` lossless & `OPUS` audio extraction
- **Serverless Multi-Platform Resolver (`/api/resolve`):** Built-in zero-cost extraction for **Reddit**, **Bluesky**, **X / Twitter**, **YouTube metadata + real timed captions**, and **direct media URLs** — zero user logins, zero database hosting costs.
- **Offline Video Brain (IndexedDB + `.vtt`/`.srt` Transcript Search):** Store saved clips & subtitles locally in the browser, search spoken phrases, and jump straight to the exact second in **Still Cinema**.
- **Ceramic Boarding-Pass QR Coaster:** Real high-EC SVG QR handoff to your phone, TV, or Koi Android APK.
- **Optional Free-Tier Analytics:** Plug in free **PostHog** (`NEXT_PUBLIC_POSTHOG_KEY`) or **Google Analytics 4** (`NEXT_PUBLIC_GA_ID`) env vars — stays at **0 telemetry** when left blank.

---

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Free Hosting (Vercel or Netlify — $0/mo)

1. Push this folder to a GitHub repo (e.g. `omkarspace/koi-web`).
2. Import into **Vercel** or **Netlify** (both `vercel.json` and `netlify.toml` already include the `COOP`/`COEP` headers required for `FFmpeg.wasm`).
3. *(Optional)* Add free analytics env vars:
   - `NEXT_PUBLIC_POSTHOG_KEY` + `NEXT_PUBLIC_POSTHOG_HOST`
   - `NEXT_PUBLIC_GA_ID`

## Optional: $0/mo Docker `yt-dlp` Engine (`/engine`)

To unlock full 4K YouTube, Instagram, and 1,000+ site downloading directly in Koi Web without paying for a VPS:

- Deploy `/engine` to **Hugging Face Spaces (Docker, port `7860`, free)**, **Render Free Web Service**, **Koyeb**, or run locally with `docker compose up` inside `engine/`.
- Set `NEXT_PUBLIC_KOI_ENGINE_URL` (or paste your engine URL inside **Pond Settings** in the browser).
