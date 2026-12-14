"use client";

import React, { useEffect, useRef } from "react";
import type { PondTheme } from "@/lib/types";

interface LivingPondCanvasProps {
  theme: PondTheme;
  isOrbiting: boolean;
  progress: number; // 0..100
  isDragOver?: boolean;
  onTapPond: () => void;
  centerLabel: string;
  centerSublabel: string;
}

export function LivingPondCanvas({
  theme,
  isOrbiting,
  progress,
  isDragOver = false,
  onTapPond,
  centerLabel,
  centerSublabel,
}: LivingPondCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ripplesRef = useRef<Array<{ r: number; alpha: number; color: string }>>([]);
  const stateRef = useRef({ theme, isOrbiting, progress, isDragOver });

  useEffect(() => {
    stateRef.current = { theme, isOrbiting, progress, isDragOver };
  }, [theme, isOrbiting, progress, isDragOver]);

  const spawnRipple = (coral = true) => {
    ripplesRef.current.push({
      r: 22,
      alpha: 0.65,
      color: coral ? "255,94,58" : "210,242,240",
    });
  };

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const startTime = performance.now();

    const draw = (now: number) => {
      const { theme: curTheme, isOrbiting: orbiting, progress: pct, isDragOver: dragOver } =
        stateRef.current;
      const isDark = curTheme === "dark";
      const t = (now - startTime) / 1000;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = 340;
      if (cv.width !== size * dpr || cv.height !== size * dpr) {
        cv.width = size * dpr;
        cv.height = size * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const R = dragOver ? 142 : 136;

      const tracePond = (r: number) => {
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          const wob =
            Math.sin(a * 3 + 0.4 + t * 0.32) * 3.1 +
            Math.cos(a * 2 - 0.8 - t * 0.24) * 2.3;
          const px = cx + Math.cos(a) * (r + wob);
          const py = cy + Math.sin(a) * (r + wob);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      };

      // Subtle outer ceramic bank shadow
      tracePond(R + 9);
      ctx.fillStyle = isDark
        ? dragOver
          ? "rgba(255,94,58,0.14)"
          : "rgba(255,255,255,0.045)"
        : dragOver
        ? "rgba(217,69,26,0.14)"
        : "rgba(90,78,66,0.10)";
      ctx.fill();

      // Clip interior water
      ctx.save();
      tracePond(R);
      ctx.clip();

      const wg = ctx.createRadialGradient(cx - 16, cy - 22, 12, cx, cy, R + 12);
      if (isDark) {
        wg.addColorStop(0, "#1D444A");
        wg.addColorStop(0.54, "#10272C");
        wg.addColorStop(0.88, "#0B1518");
        wg.addColorStop(1, "#070D0F");
      } else {
        wg.addColorStop(0, "#E4F3F1");
        wg.addColorStop(0.56, "#CBE2E0");
        wg.addColorStop(0.88, "#B2CFD0");
        wg.addColorStop(1, "#97B8BB");
      }
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, size, size);

      // Submerged river pebbles
      const pebbles = [
        { x: cx - 54, y: cy + 56, rx: 17, ry: 11, rot: 0.4 },
        { x: cx + 56, y: cy - 50, rx: 15, ry: 10, rot: -0.5 },
        { x: cx + 28, y: cy + 72, rx: 12, ry: 8, rot: 0.8 },
        { x: cx - 68, y: cy - 24, rx: 13, ry: 9, rot: -0.2 },
        { x: cx + 6, y: cy - 82, rx: 16, ry: 9, rot: 0.25 },
      ];
      for (const pb of pebbles) {
        ctx.save();
        ctx.translate(pb.x, pb.y);
        ctx.rotate(pb.rot);
        ctx.fillStyle = isDark ? "rgba(5,11,13,0.46)" : "rgba(55,92,95,0.16)";
        ctx.beginPath();
        ctx.ellipse(0, 0, pb.rx, pb.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Gently breathing underwater caustics
      ctx.strokeStyle = isDark ? "rgba(130,215,212,0.09)" : "rgba(255,255,255,0.38)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(
        cx + Math.sin(t * 0.6) * 5,
        cy + Math.cos(t * 0.5) * 4,
        52 + Math.sin(t * 0.8) * 3,
        45 + Math.cos(t * 0.7) * 3,
        0.25,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(
        cx - Math.cos(t * 0.45) * 4,
        cy + Math.sin(t * 0.55) * 4,
        90 + Math.cos(t * 0.6) * 3,
        76 + Math.sin(t * 0.6) * 3,
        -0.3,
        0,
        Math.PI * 2
      );
      ctx.stroke();

      // Interactive tap ripples
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const rp = ripplesRef.current[i];
        rp.r += 1.65;
        rp.alpha -= 0.011;
        if (rp.alpha <= 0) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(${rp.color},${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Yin-Yang Orbit progress track when downloading or transcoding
      const orbitR = 82;
      const baseAngle = t * (orbiting ? 1.55 : 0.48);

      if (orbiting) {
        const sweep = Math.max(0.18, Math.min(0.95, pct / 100)) * Math.PI;
        ctx.strokeStyle = isDark ? "rgba(255,255,255,0.09)" : "rgba(20,55,60,0.11)";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.lineCap = "round";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#FF5E3A";
        ctx.shadowColor = "rgba(255,94,58,0.82)";
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(cx, cy, orbitR, baseAngle - sweep, baseAngle);
        ctx.stroke();

        ctx.strokeStyle = isDark ? "#E8F6F5" : "#263C47";
        ctx.shadowColor = isDark
          ? "rgba(220,245,244,0.65)"
          : "rgba(38,60,71,0.35)";
        ctx.beginPath();
        ctx.arc(cx, cy, orbitR, baseAngle + Math.PI - sweep, baseAngle + Math.PI);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else {
        // Subtle ambient concentric rings
        const pulse = (t * 20) % 72;
        ctx.strokeStyle = `rgba(255,115,78,${Math.max(0, 0.28 - pulse / 260).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 40 + pulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw equal-size 6-facet Origami Koi
      const drawKoi = (
        x: number,
        y: number,
        ang: number,
        variant: "coral" | "pearl",
        isShadow: boolean,
        phase: number
      ) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.scale(1.04, 1.04);

        const w1 = Math.sin(t * (orbiting ? 9.5 : 4.2) + phase) * 3.1;
        const w2 = Math.sin(t * (orbiting ? 9.5 : 4.2) + phase - 1.1) * 5.2;

        const col =
          variant === "coral"
            ? {
                glow: "rgba(255,94,58,0.34)",
                p1: "#FFA076",
                p2: "#FF5E3A",
                p3: "#FF7A52",
                p4: "#D9381C",
                p5: "#F44E2A",
                p6: "#B82512",
                f1: "rgba(255,124,84,0.92)",
                f2: "rgba(214,52,26,0.92)",
                t1: "#FF825C",
                t2: "#CC2E16",
                crown: null as string | null,
              }
            : isDark
            ? {
                glow: "rgba(210,242,240,0.26)",
                p1: "#FFFFFF",
                p2: "#E4ECEC",
                p3: "#F2F6F6",
                p4: "#B8C9CA",
                p5: "#D8E4E5",
                p6: "#94ABAD",
                f1: "rgba(235,246,246,0.9)",
                f2: "rgba(175,198,200,0.88)",
                t1: "#EFF6F6",
                t2: "#A8BCBE",
                crown: "#FF4E2A",
              }
            : {
                glow: "rgba(30,72,82,0.18)",
                p1: "#3A4F5C",
                p2: "#1F2F3A",
                p3: "#2E424E",
                p4: "#16232C",
                p5: "#253742",
                p6: "#111B22",
                f1: "rgba(58,79,92,0.88)",
                f2: "rgba(25,38,48,0.88)",
                t1: "#354A57",
                t2: "#18252E",
                crown: "#FF5E3A",
              };

        if (!isShadow) {
          const g = ctx.createRadialGradient(2, 0, 2, 0, 0, 40);
          g.addColorStop(0, col.glow);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, 40, 0, Math.PI * 2);
          ctx.fill();
        }

        const poly = (pts: [number, number][], fill: string) => {
          ctx.fillStyle = isShadow
            ? isDark
              ? "rgba(0,0,0,0.48)"
              : "rgba(12,35,40,0.16)"
            : fill;
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.closePath();
          ctx.fill();
        };

        poly([[24, 0], [8.5, -9], [3.5, 0]], col.p1);
        poly([[24, 0], [3.5, 0], [8.5, 9]], col.p2);
        poly([[8.5, -9], [-9, -7 + w1 * 0.45], [3.5, 0]], col.p3);
        poly([[8.5, 9], [3.5, 0], [-9, 7 + w1 * 0.45]], col.p4);
        poly([[3.5, 0], [-9, -7 + w1 * 0.45], [-22, w2 * 0.62]], col.p5);
        poly([[3.5, 0], [-22, w2 * 0.62], [-9, 7 + w1 * 0.45]], col.p6);
        poly([[6.5, -8], [-3, -18.5 + w1 * 0.3], [-5, -6.5]], col.f1);
        poly([[6.5, 8], [-3, 18.5 + w1 * 0.3], [-5, 6.5]], col.f2);
        poly([[-21, w2 * 0.62], [-34, -10 + w2], [-27.5, w2 * 0.82]], col.t1);
        poly([[-21, w2 * 0.62], [-27.5, w2 * 0.82], [-34, 10 + w2]], col.t2);

        if (!isShadow && col.crown) {
          ctx.fillStyle = col.crown;
          ctx.beginPath();
          ctx.arc(12.5, 0, 2.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      const rCur = orbiting ? orbitR : 74;
      const a1 = baseAngle;
      const a2 = baseAngle + Math.PI;
      const x1 = cx + Math.cos(a1) * rCur;
      const y1 = cy + Math.sin(a1) * rCur;
      const x2 = cx + Math.cos(a2) * rCur;
      const y2 = cy + Math.sin(a2) * rCur;

      drawKoi(x1 + 7, y1 + 10, a1 + Math.PI / 2, "coral", true, 0);
      drawKoi(x2 + 7, y2 + 10, a2 + Math.PI / 2, "pearl", true, 2.4);
      drawKoi(x2, y2, a2 + Math.PI / 2, "pearl", false, 2.4);
      drawKoi(x1, y1, a1 + Math.PI / 2, "coral", false, 0);

      // Subtle glass water sheen arc
      ctx.strokeStyle = isDark ? "rgba(200,240,238,0.16)" : "rgba(255,255,255,0.60)";
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, R - 9, -2.55, -1.75);
      ctx.stroke();

      ctx.restore();

      // Pond ceramic rim stroke
      tracePond(R);
      ctx.strokeStyle = dragOver
        ? "#FF5E3A"
        : isDark
        ? "rgba(165,215,212,0.22)"
        : "rgba(42,78,82,0.24)";
      ctx.lineWidth = dragOver ? 2.4 : 1.6;
      ctx.stroke();

      // Rim-resting lily pads
      const drawLily = (
        x: number,
        y: number,
        r: number,
        notch: number,
        bud: boolean
      ) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = isDark ? "rgba(0,0,0,0.44)" : "rgba(15,48,45,0.16)";
        ctx.beginPath();
        ctx.arc(3, 4, r, notch + 0.22, notch + Math.PI * 2 - 0.22);
        ctx.lineTo(3, 4);
        ctx.closePath();
        ctx.fill();

        const lg = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r);
        if (isDark) {
          lg.addColorStop(0, "#3C6E58");
          lg.addColorStop(1, "#1E3C31");
        } else {
          lg.addColorStop(0, "#6CA387");
          lg.addColorStop(1, "#44785E");
        }
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(0, 0, r, notch + 0.22, notch + Math.PI * 2 - 0.22);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = isDark ? "rgba(165,220,192,0.20)" : "rgba(255,255,255,0.32)";
        ctx.lineWidth = 0.9;
        for (let k = 1; k <= 5; k++) {
          const va = notch + 0.55 + k * 0.95;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(va) * r * 0.78, Math.sin(va) * r * 0.78);
          ctx.stroke();
        }
        if (bud) {
          ctx.fillStyle = "#FF7B57";
          ctx.beginPath();
          ctx.ellipse(3, -2, 6, 3.8, -0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#FFD6C7";
          ctx.beginPath();
          ctx.ellipse(2, -2.5, 3, 1.9, -0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      drawLily(cx - 94, cy - 78, 26, 0.7 + Math.sin(t * 0.5) * 0.04, false);
      drawLily(cx + 96, cy + 80, 21, -2.2 + Math.cos(t * 0.45) * 0.04, true);

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <button
      type="button"
      onClick={() => {
        spawnRipple(true);
        onTapPond();
      }}
      className="group relative flex h-[340px] w-[340px] cursor-pointer items-center justify-center rounded-full focus:outline-none"
      aria-label="Drop or catch media in the Living Zen Pond"
    >
      <canvas
        ref={canvasRef}
        className="h-[340px] w-[340px] transition-transform duration-300 group-hover:scale-[1.02]"
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={`font-editorial text-[30px] font-semibold leading-none tracking-tight transition-transform duration-200 group-hover:scale-105 ${
            theme === "dark"
              ? "text-[#F8F4EE] drop-shadow-[0_2px_14px_rgba(0,0,0,0.75)]"
              : "text-[#142325] drop-shadow-[0_2px_12px_rgba(255,255,255,0.85)]"
          }`}
        >
          {centerLabel}
        </span>
        <span
          className={`font-mono-tabular mt-1.5 text-[11px] font-medium ${
            theme === "dark" ? "text-[#B9CECF]" : "text-[#3C585C]"
          }`}
        >
          {centerSublabel}
        </span>
      </div>
    </button>
  );
}
