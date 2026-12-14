"use client";

import React, { useEffect, useRef } from "react";
import type { PondTheme } from "@/lib/types";

interface FullscreenPondBgProps {
  theme: PondTheme;
  isCatching: boolean;
  isDragOver: boolean;
}

type KoiVariety = "kohaku" | "sanke" | "yamabuki" | "benigoi" | "platinum";

interface SpinePoint {
  x: number;
  y: number;
}

interface KoiFish {
  variety: KoiVariety;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  turnTarget: number;
  turnTimer: number;
  speed: number;
  baseSpeed: number;
  scale: number;
  depth: number; // 0.55 (deep) to 1.0 (near surface)
  phase: number;
  spine: SpinePoint[];
  spots: Array<{ seg: number; r: number; off: number; color: string }>;
}

interface Pebble {
  nx: number;
  ny: number;
  rx: number;
  ry: number;
  rot: number;
  shade: number;
}

interface LilyPad {
  nx: number;
  ny: number;
  r: number;
  notchAngle: number;
  phase: number;
  hasBud?: boolean;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  accent: boolean;
}

const PEBBLES: Pebble[] = [
  { nx: 0.08, ny: 0.16, rx: 34, ry: 24, rot: 0.4, shade: 0.12 },
  { nx: 0.14, ny: 0.23, rx: 20, ry: 15, rot: 1.1, shade: 0.17 },
  { nx: 0.22, ny: 0.11, rx: 28, ry: 20, rot: -0.5, shade: 0.1 },
  { nx: 0.34, ny: 0.18, rx: 18, ry: 14, rot: 0.8, shade: 0.14 },
  { nx: 0.72, ny: 0.13, rx: 32, ry: 22, rot: -0.3, shade: 0.12 },
  { nx: 0.84, ny: 0.21, rx: 26, ry: 19, rot: 0.6, shade: 0.15 },
  { nx: 0.91, ny: 0.15, rx: 22, ry: 16, rot: 1.4, shade: 0.1 },
  { nx: 0.09, ny: 0.52, rx: 25, ry: 18, rot: 0.2, shade: 0.13 },
  { nx: 0.18, ny: 0.68, rx: 38, ry: 27, rot: -0.7, shade: 0.11 },
  { nx: 0.12, ny: 0.84, rx: 30, ry: 21, rot: 0.5, shade: 0.15 },
  { nx: 0.27, ny: 0.88, rx: 24, ry: 17, rot: -0.2, shade: 0.12 },
  { nx: 0.46, ny: 0.84, rx: 20, ry: 15, rot: 0.9, shade: 0.11 },
  { nx: 0.65, ny: 0.86, rx: 34, ry: 23, rot: -0.4, shade: 0.13 },
  { nx: 0.81, ny: 0.78, rx: 28, ry: 20, rot: 0.7, shade: 0.14 },
  { nx: 0.89, ny: 0.87, rx: 36, ry: 25, rot: -0.8, shade: 0.11 },
  { nx: 0.93, ny: 0.56, rx: 24, ry: 18, rot: 0.3, shade: 0.13 },
  { nx: 0.58, ny: 0.22, rx: 19, ry: 14, rot: 1.2, shade: 0.1 },
  { nx: 0.41, ny: 0.73, rx: 22, ry: 16, rot: -0.6, shade: 0.12 },
];

const LILY_PADS: LilyPad[] = [
  { nx: 0.085, ny: 0.83, r: 58, notchAngle: 0.55, phase: 0.2, hasBud: true },
  { nx: 0.15, ny: 0.91, r: 40, notchAngle: 1.9, phase: 1.7 },
  { nx: 0.915, ny: 0.19, r: 54, notchAngle: 3.6, phase: 2.8 },
  { nx: 0.855, ny: 0.12, r: 34, notchAngle: 4.7, phase: 4.1 },
  { nx: 0.93, ny: 0.84, r: 46, notchAngle: 2.5, phase: 5.2 },
];

function createKoi(
  variety: KoiVariety,
  x: number,
  y: number,
  angle: number,
  scale: number,
  depth: number,
  speed: number,
  phase: number
): KoiFish {
  const segCount = 14;
  const segLen = 7.4 * scale;
  const spine: SpinePoint[] = [];
  for (let i = 0; i < segCount; i++) {
    spine.push({
      x: x - Math.cos(angle) * segLen * i,
      y: y - Math.sin(angle) * segLen * i,
    });
  }

  const spots: KoiFish["spots"] = [];
  if (variety === "kohaku") {
    spots.push(
      { seg: 2.1, r: 9.5 * scale, off: 0.4 * scale, color: "#E64E29" },
      { seg: 5.2, r: 10.5 * scale, off: -1.1 * scale, color: "#DD4320" },
      { seg: 8.4, r: 6.2 * scale, off: 0.6 * scale, color: "#E64E29" }
    );
  } else if (variety === "sanke") {
    spots.push(
      { seg: 2.6, r: 9.2 * scale, off: -0.6 * scale, color: "#E24924" },
      { seg: 6.2, r: 8.6 * scale, off: 1.1 * scale, color: "#D63F1E" },
      { seg: 4.1, r: 4.2 * scale, off: 2.2 * scale, color: "#1C1A19" },
      { seg: 7.8, r: 4.4 * scale, off: -1.6 * scale, color: "#1C1A19" }
    );
  } else if (variety === "benigoi") {
    spots.push(
      { seg: 3.4, r: 8.5 * scale, off: 0, color: "#F26E47" },
      { seg: 7.0, r: 6.4 * scale, off: 0.5 * scale, color: "#C9391A" }
    );
  }

  return {
    variety,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    angle,
    turnTarget: 0,
    turnTimer: 2 + Math.random() * 4,
    speed,
    baseSpeed: speed,
    scale,
    depth,
    phase,
    spine,
    spots,
  };
}

function bodyWidthAt(t: number): number {
  // t in [0..1] from nose to tail tip
  if (t < 0.18) {
    // Rounded nose broadening into shoulders
    return Math.sin((t / 0.18) * (Math.PI / 2)) * 1.0;
  }
  // Smooth organic taper toward narrow peduncle
  const u = (t - 0.18) / 0.82;
  return Math.max(0.11, Math.pow(1 - u, 1.38));
}

export function FullscreenPondBg({
  theme,
  isCatching,
  isDragOver,
}: FullscreenPondBgProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ theme, isCatching, isDragOver });

  useEffect(() => {
    stateRef.current = { theme, isCatching, isDragOver };
  }, [theme, isCatching, isDragOver]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(height * dpr);
      cv.style.width = `${width}px`;
      cv.style.height = `${height}px`;
    };
    resize();

    // Seed 7 graceful koi across foreground & deeper pond layers
    const koiList: KoiFish[] = [
      createKoi("kohaku", width * 0.22, height * 0.34, 0.35, 1.18, 1.0, 0.72, 0.0),
      createKoi("platinum", width * 0.78, height * 0.64, Math.PI + 0.3, 1.12, 0.98, 0.68, 1.8),
      createKoi("sanke", width * 0.68, height * 0.26, 2.4, 1.02, 0.92, 0.62, 3.1),
      createKoi("yamabuki", width * 0.3, height * 0.74, -0.55, 0.98, 0.88, 0.58, 4.4),
      createKoi("benigoi", width * 0.84, height * 0.42, 2.9, 0.92, 0.84, 0.64, 2.2),
      createKoi("kohaku", width * 0.16, height * 0.62, -0.9, 0.74, 0.56, 0.46, 5.1),
      createKoi("yamabuki", width * 0.56, height * 0.82, -2.5, 0.72, 0.52, 0.44, 0.9),
    ];

    const ripples: Ripple[] = [
      { x: width * 0.28, y: height * 0.24, r: 28, maxR: 130, alpha: 0.24, accent: false },
      { x: width * 0.74, y: height * 0.72, r: 46, maxR: 145, alpha: 0.18, accent: false },
    ];
    let lastPointerRipple = 0;

    const addRipple = (x: number, y: number, maxR = 110, accent = false) => {
      ripples.push({ x, y, r: 6, maxR, alpha: accent ? 0.5 : 0.3, accent });
      if (ripples.length > 22) ripples.shift();
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastPointerRipple > 240) {
        lastPointerRipple = now;
        addRipple(e.clientX, e.clientY, 85, false);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest("button, input, a, form")) return;
      addRipple(e.clientX, e.clientY, 150, true);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let ambientRippleTimer = 2.2;

    const drawKoi = (koi: KoiFish, timeSec: number, isDark: boolean) => {
      const s = koi.scale;
      const segs = koi.spine;
      const n = segs.length;
      const halfW = 14.2 * s;

      // Compute perpendicular normal at each spine node
      const leftPts: SpinePoint[] = [];
      const rightPts: SpinePoint[] = [];
      const tangents: Array<{ tx: number; ty: number }> = [];

      for (let i = 0; i < n; i++) {
        const prev = segs[Math.max(0, i - 1)];
        const next = segs[Math.min(n - 1, i + 1)];
        const dx = prev.x - next.x;
        const dy = prev.y - next.y;
        const len = Math.hypot(dx, dy) || 1;
        const tx = dx / len;
        const ty = dy / len;
        tangents.push({ tx, ty });

        const nx = -ty;
        const ny = tx;
        const w = halfW * bodyWidthAt(i / (n - 1));
        leftPts.push({ x: segs[i].x + nx * w, y: segs[i].y + ny * w });
        rightPts.push({ x: segs[i].x - nx * w, y: segs[i].y - ny * w });
      }

      const drawBodyPath = (ox: number, oy: number) => {
        ctx.beginPath();
        // Rounded snout tip ahead of spine[0]
        const headX = segs[0].x + tangents[0].tx * (8 * s) + ox;
        const headY = segs[0].y + tangents[0].ty * (8 * s) + oy;
        ctx.moveTo(headX, headY);
        for (let i = 0; i < n; i++) {
          ctx.lineTo(leftPts[i].x + ox, leftPts[i].y + oy);
        }
        // Flowing bifurcated caudal fin extending behind spine[n-1]
        const tailBase = segs[n - 1];
        const tLast = tangents[n - 1];
        const wag = Math.sin(timeSec * 5.2 + koi.phase) * 7.5 * s;
        const tnx = -tLast.ty;
        const tny = tLast.tx;
        const tailLen = 22 * s;
        const tailSpread = 12 * s;

        const lobe1X = tailBase.x - tLast.tx * tailLen + tnx * (tailSpread + wag * 0.5) + ox;
        const lobe1Y = tailBase.y - tLast.ty * tailLen + tny * (tailSpread + wag * 0.5) + oy;
        const notchX = tailBase.x - tLast.tx * (tailLen * 0.55) + tnx * (wag * 0.35) + ox;
        const notchY = tailBase.y - tLast.ty * (tailLen * 0.55) + tny * (wag * 0.35) + oy;
        const lobe2X = tailBase.x - tLast.tx * tailLen - tnx * (tailSpread - wag * 0.5) + ox;
        const lobe2Y = tailBase.y - tLast.ty * tailLen - tny * (tailSpread - wag * 0.5) + oy;

        ctx.quadraticCurveTo(
          leftPts[n - 1].x - tLast.tx * (9 * s) + ox,
          leftPts[n - 1].y - tLast.ty * (9 * s) + oy,
          lobe1X,
          lobe1Y
        );
        ctx.quadraticCurveTo(notchX, notchY, lobe2X, lobe2Y);
        ctx.quadraticCurveTo(
          rightPts[n - 1].x - tLast.tx * (9 * s) + ox,
          rightPts[n - 1].y - tLast.ty * (9 * s) + oy,
          rightPts[n - 1].x + ox,
          rightPts[n - 1].y + oy
        );

        for (let i = n - 2; i >= 0; i--) {
          ctx.lineTo(rightPts[i].x + ox, rightPts[i].y + oy);
        }
        ctx.closePath();
      };

      const drawPectoralFins = (ox: number, oy: number, fill: string) => {
        const shoulder = segs[2];
        const t2 = tangents[2];
        const ang = Math.atan2(t2.ty, t2.tx);
        const flutter = Math.sin(timeSec * 3.8 + koi.phase) * 0.14;

        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(shoulder.x + ox, shoulder.y + oy);
          ctx.rotate(ang + side * (1.05 + flutter));
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(
            14 * s,
            side * 9 * s,
            24 * s,
            side * 4 * s,
            21 * s,
            -side * 5 * s
          );
          ctx.bezierCurveTo(13 * s, -side * 8 * s, 5 * s, -side * 3 * s, 0, 0);
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.restore();
        }
      };

      ctx.save();
      ctx.globalAlpha = koi.depth;

      // 1. Soft underwater drop shadow on the pond floor
      const shadowDx = 14 * koi.depth;
      const shadowDy = 20 * koi.depth;
      const shadowFill = isDark
        ? `rgba(2, 6, 8, ${0.44 * koi.depth})`
        : `rgba(22, 48, 52, ${0.18 * koi.depth})`;
      drawPectoralFins(shadowDx, shadowDy, shadowFill);
      drawBodyPath(shadowDx, shadowDy);
      ctx.fillStyle = shadowFill;
      ctx.fill();

      // 2. Translucent pectoral fins + silky translucent veil caudal fin
      const finColor =
        koi.variety === "yamabuki"
          ? "rgba(239, 206, 138, 0.44)"
          : koi.variety === "benigoi"
          ? "rgba(242, 114, 78, 0.44)"
          : "rgba(245, 240, 232, 0.48)";
      drawPectoralFins(0, 0, finColor);

      // Silky translucent caudal veil behind the body
      {
        const tailBase = segs[n - 1];
        const tLast = tangents[n - 1];
        const wag = Math.sin(timeSec * 4.8 + koi.phase) * 9 * s;
        const tnx = -tLast.ty;
        const tny = tLast.tx;
        const veilLen = 28 * s;
        const veilSpread = 16.5 * s;

        ctx.beginPath();
        ctx.moveTo(tailBase.x, tailBase.y);
        ctx.quadraticCurveTo(
          tailBase.x - tLast.tx * (13 * s) + tnx * (11 * s + wag * 0.4),
          tailBase.y - tLast.ty * (13 * s) + tny * (11 * s + wag * 0.4),
          tailBase.x - tLast.tx * veilLen + tnx * (veilSpread + wag * 0.65),
          tailBase.y - tLast.ty * veilLen + tny * (veilSpread + wag * 0.65)
        );
        ctx.quadraticCurveTo(
          tailBase.x - tLast.tx * (veilLen * 0.62) + tnx * (wag * 0.45),
          tailBase.y - tLast.ty * (veilLen * 0.62) + tny * (wag * 0.45),
          tailBase.x - tLast.tx * veilLen - tnx * (veilSpread - wag * 0.65),
          tailBase.y - tLast.ty * veilLen - tny * (veilSpread - wag * 0.65)
        );
        ctx.quadraticCurveTo(
          tailBase.x - tLast.tx * (13 * s) - tnx * (11 * s - wag * 0.4),
          tailBase.y - tLast.ty * (13 * s) - tny * (11 * s - wag * 0.4),
          tailBase.x,
          tailBase.y
        );
        ctx.closePath();
        ctx.fillStyle = finColor;
        ctx.fill();
      }

      // 3. Main koi body fill + variety markings clipped inside body
      let baseBody = "#F4EFE7";
      if (koi.variety === "yamabuki") baseBody = "#E5BA6B";
      else if (koi.variety === "benigoi") baseBody = "#DD4B26";
      else if (koi.variety === "platinum") baseBody = "#EFECE6";

      ctx.save();
      drawBodyPath(0, 0);
      ctx.fillStyle = baseBody;
      ctx.fill();
      ctx.clip();

      // Organic Nishikigoi dorsal patches
      for (const sp of koi.spots) {
        const idx = Math.min(n - 2, Math.floor(sp.seg));
        const frac = sp.seg - idx;
        const px = segs[idx].x + (segs[idx + 1].x - segs[idx].x) * frac;
        const py = segs[idx].y + (segs[idx + 1].y - segs[idx].y) * frac;
        const nx = -tangents[idx].ty;
        const ny = tangents[idx].tx;
        ctx.beginPath();
        ctx.ellipse(
          px + nx * sp.off,
          py + ny * sp.off,
          sp.r * 1.25,
          sp.r * 0.9,
          Math.atan2(tangents[idx].ty, tangents[idx].tx),
          0,
          Math.PI * 2
        );
        ctx.fillStyle = sp.color;
        ctx.fill();
      }

      // Subtle dorsal spine specular highlight for realism
      ctx.beginPath();
      for (let i = 1; i < n - 3; i++) {
        if (i === 1) ctx.moveTo(segs[i].x, segs[i].y);
        else ctx.lineTo(segs[i].x, segs[i].y);
      }
      ctx.strokeStyle = isDark
        ? "rgba(255, 255, 255, 0.24)"
        : "rgba(255, 255, 255, 0.36)";
      ctx.lineWidth = 3.2 * s;
      ctx.lineCap = "round";
      ctx.stroke();

      ctx.restore();

      // 4. Tiny realistic side-set eyes
      const eyeBase = segs[1];
      const t0 = tangents[0];
      const enx = -t0.ty;
      const eny = t0.tx;
      ctx.fillStyle = "rgba(18, 16, 15, 0.72)";
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(
          eyeBase.x + t0.tx * (3.2 * s) + enx * (side * 6.8 * s),
          eyeBase.y + t0.ty * (3.2 * s) + eny * (side * 6.8 * s),
          1.45 * s,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      ctx.restore();
    };

    const drawLilyPad = (pad: LilyPad, timeSec: number, isDark: boolean) => {
      const driftX = Math.sin(timeSec * 0.28 + pad.phase) * 5;
      const driftY = Math.cos(timeSec * 0.22 + pad.phase) * 4;
      const x = pad.nx * width + driftX;
      const y = pad.ny * height + driftY;
      const rot = pad.notchAngle + Math.sin(timeSec * 0.18 + pad.phase) * 0.05;
      const gap = 0.28;

      ctx.save();
      // Underwater shadow
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 14);
      ctx.arc(x + 10, y + 14, pad.r, rot + gap, rot + Math.PI * 2 - gap);
      ctx.closePath();
      ctx.fillStyle = isDark ? "rgba(2, 6, 8, 0.42)" : "rgba(20, 44, 46, 0.14)";
      ctx.fill();

      // Leaf body
      const lg = ctx.createRadialGradient(x - pad.r * 0.2, y - pad.r * 0.2, 4, x, y, pad.r);
      if (isDark) {
        lg.addColorStop(0, "rgba(44, 78, 63, 0.68)");
        lg.addColorStop(0.75, "rgba(26, 52, 43, 0.72)");
        lg.addColorStop(1, "rgba(16, 36, 31, 0.78)");
      } else {
        lg.addColorStop(0, "rgba(104, 146, 118, 0.72)");
        lg.addColorStop(0.75, "rgba(76, 118, 92, 0.76)");
        lg.addColorStop(1, "rgba(56, 94, 72, 0.82)");
      }

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, pad.r, rot + gap, rot + Math.PI * 2 - gap);
      ctx.closePath();
      ctx.fillStyle = lg;
      ctx.fill();

      // Delicate leaf veins
      ctx.strokeStyle = isDark
        ? "rgba(128, 178, 152, 0.14)"
        : "rgba(235, 246, 236, 0.24)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const va = rot + gap + 0.35 + (i / 8) * (Math.PI * 2 - gap * 2 - 0.5);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(va) * pad.r * 0.88, y + Math.sin(va) * pad.r * 0.88);
        ctx.stroke();
      }

      // Single serene lotus bud on primary bottom-left pad
      if (pad.hasBud) {
        const bx = x - pad.r * 0.24;
        const by = y - pad.r * 0.18;
        for (let p = 0; p < 6; p++) {
          const pa = (p / 6) * Math.PI * 2 + timeSec * 0.04;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(pa);
          ctx.beginPath();
          ctx.ellipse(7, 0, 8.5, 4.2, 0, 0, Math.PI * 2);
          ctx.fillStyle = isDark
            ? "rgba(242, 224, 214, 0.78)"
            : "rgba(255, 248, 244, 0.88)";
          ctx.fill();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#E8B86A";
        ctx.fill();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeSec = now / 1000;
      const { theme: curTheme, isCatching: catching, isDragOver: dragOver } =
        stateRef.current;
      const isDark = curTheme === "dark";

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Deep Ambient Water Bed
      const bg = ctx.createRadialGradient(
        width * 0.46,
        height * 0.42,
        Math.min(width, height) * 0.04,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78
      );
      if (isDark) {
        bg.addColorStop(0, dragOver ? "#1B3F46" : "#133037");
        bg.addColorStop(0.45, "#0B1E23");
        bg.addColorStop(0.82, "#071114");
        bg.addColorStop(1, "#050A0C");
      } else {
        bg.addColorStop(0, dragOver ? "#DCF0EC" : "#E5F0ED");
        bg.addColorStop(0.48, "#CBE0DE");
        bg.addColorStop(0.84, "#B2CBCB");
        bg.addColorStop(1, "#9BB7B9");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // 2. Submerged River Pebbles (soft wet-stone radial shading on pond floor)
      for (const p of PEBBLES) {
        ctx.save();
        ctx.translate(p.nx * width, p.ny * height);
        ctx.rotate(p.rot);
        const sg = ctx.createRadialGradient(-p.rx * 0.25, -p.ry * 0.25, 2, 0, 0, p.rx);
        if (isDark) {
          sg.addColorStop(0, `rgba(28, 60, 66, ${p.shade * 1.4})`);
          sg.addColorStop(0.7, `rgba(5, 13, 16, ${p.shade * 2.4})`);
          sg.addColorStop(1, "rgba(4, 10, 12, 0)");
        } else {
          sg.addColorStop(0, `rgba(128, 162, 162, ${p.shade * 1.3})`);
          sg.addColorStop(0.75, `rgba(74, 104, 106, ${p.shade * 1.2})`);
          sg.addColorStop(1, "rgba(74, 104, 106, 0)");
        }
        ctx.beginPath();
        ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.restore();
      }

      // 3. Slow Underwater Caustic Shimmer Ribbons
      ctx.save();
      ctx.globalCompositeOperation = isDark ? "screen" : "soft-light";
      for (let i = 0; i < 4; i++) {
        const cx =
          width * (0.22 + i * 0.2) + Math.sin(timeSec * 0.22 + i * 1.7) * 70;
        const cy =
          height * (0.28 + (i % 2) * 0.42) + Math.cos(timeSec * 0.19 + i) * 55;
        const rad = Math.min(width, height) * (0.22 + (i % 2) * 0.08);
        const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
        if (isDark) {
          cg.addColorStop(0, "rgba(116, 196, 198, 0.055)");
          cg.addColorStop(1, "rgba(116, 196, 198, 0)");
        } else {
          cg.addColorStop(0, "rgba(255, 255, 255, 0.24)");
          cg.addColorStop(1, "rgba(255, 255, 255, 0)");
        }
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();

      // 4. Update & Draw Koi Fish (sorted deep -> surface)
      const cx = width * 0.5;
      const cy = height * 0.5;

      for (const koi of koiList) {
        koi.turnTimer -= dt;
        if (koi.turnTimer <= 0) {
          koi.turnTimer = 2.2 + Math.random() * 3.8;
          koi.turnTarget = (Math.random() - 0.5) * 0.55;
        }

        let desiredTurn = koi.turnTarget;

        // When catching a stream, gently guide koi into a calm wide orbit around the search bar
        if (catching) {
          const dx = koi.x - cx;
          const dy = koi.y - cy;
          const dist = Math.hypot(dx, dy) || 1;
          const orbitR = Math.min(width, height) * (0.28 + (1 - koi.depth) * 0.18);
          const tangentAngle = Math.atan2(dy, dx) + Math.PI / 2;
          const radialPull = (dist - orbitR) * 0.004;
          const targetAngle = tangentAngle + Math.atan(radialPull);
          let diff = targetAngle - koi.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          desiredTurn = diff * 1.4;
          koi.speed += (koi.baseSpeed * 1.65 - koi.speed) * 0.04;
        } else {
          koi.speed += (koi.baseSpeed - koi.speed) * 0.03;

          // Gentle soft steering away from viewport margins
          const margin = 120;
          let steerX = 0;
          let steerY = 0;
          if (koi.x < margin) steerX += (margin - koi.x) / margin;
          if (koi.x > width - margin) steerX -= (koi.x - (width - margin)) / margin;
          if (koi.y < margin) steerY += (margin - koi.y) / margin;
          if (koi.y > height - margin) steerY -= (koi.y - (height - margin)) / margin;

          if (steerX !== 0 || steerY !== 0) {
            const awayAngle = Math.atan2(steerY, steerX);
            let diff = awayAngle - koi.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            desiredTurn += diff * 1.3;
          }
        }

        koi.angle += desiredTurn * dt;
        const step = koi.speed * 60 * dt;
        koi.x += Math.cos(koi.angle) * step;
        koi.y += Math.sin(koi.angle) * step;

        // Wrap smoothly only if viewport shrunk dramatically
        if (koi.x < -180) koi.x = width + 140;
        if (koi.x > width + 180) koi.x = -140;
        if (koi.y < -180) koi.y = height + 140;
        if (koi.y > height + 180) koi.y = -140;

        // Update articulated spine with subtle swimming undulation
        const segLen = 7.4 * koi.scale;
        const swimWave = Math.sin(timeSec * (catching ? 6.4 : 3.4) + koi.phase);
        koi.spine[0].x = koi.x;
        koi.spine[0].y = koi.y;

        for (let i = 1; i < koi.spine.length; i++) {
          const prev = koi.spine[i - 1];
          const cur = koi.spine[i];
          const dx = cur.x - prev.x;
          const dy = cur.y - prev.y;
          const baseAng = Math.atan2(dy, dx);
          const waveStrength = (i / koi.spine.length) * 0.055;
          const wagAng =
            baseAng +
            Math.sin(timeSec * (catching ? 6.4 : 3.4) - i * 0.42 + koi.phase) *
              waveStrength *
              (0.6 + Math.abs(swimWave) * 0.4);
          cur.x = prev.x + Math.cos(wagAng) * segLen;
          cur.y = prev.y + Math.sin(wagAng) * segLen;
        }
      }

      // Draw deeper koi first, surface koi above
      const sorted = [...koiList].sort((a, b) => a.depth - b.depth);
      for (const koi of sorted) {
        drawKoi(koi, timeSec, isDark);
      }

      // 5. Floating Lily Pads at Pond Corners
      for (const pad of LILY_PADS) {
        drawLilyPad(pad, timeSec, isDark);
      }

      // 6. Natural & Interactive Water Surface Ripples
      ambientRippleTimer -= dt;
      if (ambientRippleTimer <= 0) {
        ambientRippleTimer = 3.2 + Math.random() * 3.5;
        addRipple(
          width * (0.14 + Math.random() * 0.72),
          height * (0.16 + Math.random() * 0.68),
          95 + Math.random() * 45,
          false
        );
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 34 * dt;
        rp.alpha *= 1 - 0.85 * dt;
        if (rp.r >= rp.maxR || rp.alpha < 0.012) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = rp.accent
          ? `rgba(232, 82, 46, ${rp.alpha})`
          : isDark
          ? `rgba(196, 232, 234, ${rp.alpha * 0.55})`
          : `rgba(255, 255, 255, ${rp.alpha * 0.75})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // 7. Gentle Readability Vignette Behind Center Search Bar (No Hard Box)
      const vig = ctx.createRadialGradient(
        width * 0.5,
        height * 0.49,
        10,
        width * 0.5,
        height * 0.49,
        Math.max(width * 0.38, 360)
      );
      if (isDark) {
        vig.addColorStop(0, "rgba(6, 12, 14, 0.56)");
        vig.addColorStop(0.58, "rgba(6, 12, 14, 0.24)");
        vig.addColorStop(1, "rgba(6, 12, 14, 0)");
      } else {
        vig.addColorStop(0, "rgba(244, 240, 233, 0.64)");
        vig.addColorStop(0.58, "rgba(244, 240, 233, 0.26)");
        vig.addColorStop(1, "rgba(244, 240, 233, 0)");
      }
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
