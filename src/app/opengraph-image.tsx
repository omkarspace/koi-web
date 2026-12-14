import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Koi — Free, Open-Source Browser Video & Audio Downloader and Local FFmpeg.wasm Toolkit";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 76px",
          background:
            "radial-gradient(circle at 48% 42%, #14323A 0%, #0B1E23 48%, #050B0D 100%)",
          color: "#F2EDE6",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: "#131110",
                border: "1px solid rgba(242,237,230,0.16)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#E8522E",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              ◈
            </div>
            <span
              style={{
                fontSize: "34px",
                fontStyle: "italic",
                letterSpacing: "-0.02em",
              }}
            >
              koi
            </span>
          </div>
          <div
            style={{
              fontFamily: "monospace",
              fontSize: "16px",
              color: "rgba(242,237,230,0.6)",
              letterSpacing: "0.08em",
            }}
          >
            MIT OPEN SOURCE · ZERO ADS · IN-BROWSER
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "74px",
              lineHeight: 1.04,
              letterSpacing: "-0.03em",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Save any video or audio.</span>
            <span style={{ display: "flex", gap: "18px" }}>
              <span>Keep it</span>
              <span style={{ color: "#E8522E", fontStyle: "italic" }}>still.</span>
            </span>
          </div>

          <div
            style={{
              fontFamily: "sans-serif",
              fontSize: "24px",
              lineHeight: 1.45,
              color: "rgba(242,237,230,0.72)",
              maxWidth: "820px",
            }}
          >
            Free browser video &amp; audio downloader + local FFmpeg.wasm toolkit —
            Discord &lt;10MB exports, 5s GIFs, lossless FLAC &amp; clean EXIF metadata.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(242,237,230,0.14)",
            paddingTop: "24px",
            fontFamily: "sans-serif",
            fontSize: "18px",
            color: "rgba(242,237,230,0.58)",
          }}
        >
          <span>YouTube · X · Reddit · Bluesky · Direct Media</span>
          <span style={{ color: "#E8522E" }}>koi-web-tau.vercel.app</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
