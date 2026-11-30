import { IX, IY, OUTLINE } from './constants';
import type { Ctx, Pt } from './types';

/**
 * Primitive menggambar bangunan isometrik.
 *
 * Semua helper di sini bekerja pada koordinat tile isometrik (u, v) dan
 * dikonversi ke piksel lewat {@link point}.
 */

/** Opsi untuk {@link isoBox}. */
interface BoxOptions {
  cx: number;
  baseY: number;
  hw: number;
  hh: number;
  height: number;
  left: string;
  right: string;
  top?: string;
  outline?: string;
}

/** Titik sudut kotak isometrik. */
interface BoxResult {
  w0: Pt;
  s0: Pt;
  e0: Pt;
  n0: Pt;
  w1: Pt;
  s1: Pt;
  e1: Pt;
  n1: Pt;
}

/** Palet warna atap limas/jurai. */
interface RoofColors {
  base: string;
  dark: string;
  light: string;
  ridge: string;
}

export function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia');
  ctx.imageSmoothingEnabled = false;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return { canvas, ctx };
}

export function px(ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

export function point(cx: number, baseY: number, u: number, v: number, h = 0): Pt {
  return {
    x: Math.round(cx + (u - v) * IX),
    y: Math.round(baseY + (u + v) * IY - h),
  };
}

export function path(ctx: Ctx, pts: Pt[]): void {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

export function face(ctx: Ctx, color: string, pts: Pt[], outline = true): void {
  path(ctx, pts);
  ctx.fillStyle = color;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export function clipped(ctx: Ctx, pts: Pt[], draw: () => void): void {
  ctx.save();
  path(ctx, pts);
  ctx.clip();
  draw();
  ctx.restore();
}

export function line(ctx: Ctx, color: string, a: Pt, b: Pt, width = 1): void {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function lerp(a: Pt, b: Pt, t: number): Pt {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function shadow(ctx: Ctx, cx: number, baseY: number, rx = 22): void {
  ctx.fillStyle = 'rgba(12, 20, 10, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 2, rx, rx * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function groundDetails(ctx: Ctx, cx: number, baseY: number, seed: number): void {
  const tufts: [number, number][] = [
    [-20, 2],
    [-15, 4],
    [18, 1],
    [22, 3],
    [-10, 5],
    [12, 5],
    [25, 0],
  ];
  tufts.forEach(([dx, dy], i) => {
    if ((seed + i * 7) % 3 === 0) return;
    const x = cx + dx;
    const y = baseY + dy;
    px(ctx, '#40682c', x, y, 2, 1);
    px(ctx, '#6d9a45', x, y - 1, 1, 1);
  });
  if (seed % 2 === 0) {
    px(ctx, '#d9d7b1', cx - 24, baseY + 4);
    px(ctx, '#f1d75c', cx - 23, baseY + 4);
  }
  if (seed % 3 === 0) {
    px(ctx, '#8b8a7c', cx + 24, baseY + 5, 2, 1);
    px(ctx, '#5c5b50', cx + 25, baseY + 5);
  }
}

export function isoBox(ctx: Ctx, o: BoxOptions): BoxResult {
  const w0 = point(o.cx, o.baseY, -o.hw, o.hh);
  const s0 = point(o.cx, o.baseY, o.hw, o.hh);
  const e0 = point(o.cx, o.baseY, o.hw, -o.hh);
  const n0 = point(o.cx, o.baseY, -o.hw, -o.hh);
  const w1 = point(o.cx, o.baseY, -o.hw, o.hh, o.height);
  const s1 = point(o.cx, o.baseY, o.hw, o.hh, o.height);
  const e1 = point(o.cx, o.baseY, o.hw, -o.hh, o.height);
  const n1 = point(o.cx, o.baseY, -o.hw, -o.hh, o.height);

  const outline = o.outline ?? OUTLINE;
  // Sisi kiri (menghadap bawah-kiri), lalu sisi kanan (bawah-kanan).
  face(ctx, o.left, [w0, s0, s1, w1], false);
  face(ctx, o.right, [s0, e0, e1, s1], false);
  if (o.top) face(ctx, o.top, [w1, s1, e1, n1], false);

  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  for (const pts of [
    [w0, s0, s1, w1],
    [s0, e0, e1, s1],
  ]) {
    path(ctx, pts);
    ctx.stroke();
  }
  return { w0, s0, e0, n0, w1, s1, e1, n1 };
}

export function hipRoof(
  ctx: Ctx,
  cx: number,
  baseY: number,
  hw: number,
  hh: number,
  eaveHeight: number,
  overhang: number,
  roofHeight: number,
  colors: RoofColors,
  ridgeRatio = 0.52,
): void {
  const ew = hw + overhang;
  const eh = hh + overhang;
  const w = point(cx, baseY, -ew, eh, eaveHeight);
  const s = point(cx, baseY, ew, eh, eaveHeight);
  const e = point(cx, baseY, ew, -eh, eaveHeight);
  const n = point(cx, baseY, -ew, -eh, eaveHeight);
  const r = ew * ridgeRatio;
  const a = point(cx, baseY, -r, 0, eaveHeight + roofHeight);
  const b = point(cx, baseY, r, 0, eaveHeight + roofHeight);

  // Sisi belakang lebih dulu agar sisi depan menutupi dengan benar.
  const back = [n, e, b, a];
  face(ctx, colors.dark, back);
  clipped(ctx, back, () => {
    for (let i = 1; i < 4; i++) {
      const t = i / 4;
      line(ctx, colors.base, lerp(n, a, t), lerp(e, b, t), 1);
    }
  });

  const leftHip = [n, w, a];
  face(ctx, colors.dark, leftHip);
  clipped(ctx, leftHip, () => {
    line(ctx, colors.base, lerp(n, w, 0.5), a, 1);
  });

  const rightHip = [s, e, b];
  face(ctx, colors.base, rightHip);
  clipped(ctx, rightHip, () => {
    for (let i = 1; i < 3; i++) {
      const t = i / 3;
      line(ctx, colors.dark, lerp(s, b, t), lerp(e, b, t), 1);
    }
  });

  const front = [w, s, b, a];
  face(ctx, colors.base, front);
  clipped(ctx, front, () => {
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      line(ctx, colors.dark, lerp(w, a, t), lerp(s, b, t), 1);
    }
    for (let i = 1; i < 8; i++) {
      const t = i / 8;
      line(ctx, colors.light, lerp(w, s, t), lerp(a, b, t), 0.6);
    }
    // Cahaya atas pada bidang atap.
    line(ctx, colors.light, lerp(w, a, 0.22), lerp(s, b, 0.22), 1);
  });

  // Lis atap dan bubungan.
  line(ctx, '#3a2014', w, s, 2);
  line(ctx, '#3a2014', s, e, 2);
  line(ctx, colors.ridge, a, b, 2);
  px(ctx, colors.light, b.x, b.y, 2, 1);
}

export function timberFrame(
  ctx: Ctx,
  cx: number,
  baseY: number,
  hw: number,
  hh: number,
  height: number,
  left: string,
  right: string,
): void {
  const dark = '#4a2e17';
  const light = '#6b4425';
  const lf = [
    point(cx, baseY, -hw, hh),
    point(cx, baseY, hw, hh),
    point(cx, baseY, hw, hh, height),
    point(cx, baseY, -hw, hh, height),
  ];
  clipped(ctx, lf, () => {
    for (const u of [-hw + 0.04, -hw * 0.35, hw * 0.28, hw - 0.04]) {
      line(ctx, dark, point(cx, baseY, u, hh), point(cx, baseY, u, hh, height), 2);
      line(ctx, light, point(cx, baseY, u + 0.02, hh), point(cx, baseY, u + 0.02, hh, height), 0.7);
    }
    for (const t of [0.32, 0.66, 0.98]) {
      line(ctx, dark, point(cx, baseY, -hw, hh, height * t), point(cx, baseY, hw, hh, height * t), 1.6);
    }
    line(
      ctx,
      dark,
      point(cx, baseY, -hw * 0.35, hh, height * 0.32),
      point(cx, baseY, hw * 0.28, hh, height * 0.66),
      1.4,
    );
    line(
      ctx,
      dark,
      point(cx, baseY, hw * 0.28, hh, height * 0.32),
      point(cx, baseY, -hw * 0.35, hh, height * 0.66),
      1.4,
    );
  });

  const rf = [
    point(cx, baseY, hw, -hh),
    point(cx, baseY, hw, hh),
    point(cx, baseY, hw, hh, height),
    point(cx, baseY, hw, -hh, height),
  ];
  clipped(ctx, rf, () => {
    for (const v of [-hh + 0.04, -hh * 0.3, hh * 0.3, hh - 0.04]) {
      line(ctx, dark, point(cx, baseY, hw, v), point(cx, baseY, hw, v, height), 1.6);
    }
    line(ctx, dark, point(cx, baseY, hw, -hh, height * 0.62), point(cx, baseY, hw, hh, height * 0.62), 1.4);
  });
  line(ctx, left, point(cx, baseY, -hw, hh, height), point(cx, baseY, hw, hh, height), 1);
  line(ctx, right, point(cx, baseY, hw, -hh, height), point(cx, baseY, hw, hh, height), 1);
}

export function plankWalls(
  ctx: Ctx,
  cx: number,
  baseY: number,
  hw: number,
  hh: number,
  height: number,
  left: string,
  right: string,
  rows = 5,
): void {
  const lf = [
    point(cx, baseY, -hw, hh),
    point(cx, baseY, hw, hh),
    point(cx, baseY, hw, hh, height),
    point(cx, baseY, -hw, hh, height),
  ];
  clipped(ctx, lf, () => {
    for (let i = 1; i <= rows; i++) {
      const h = (height * i) / (rows + 1);
      line(ctx, 'rgba(40, 24, 12, 0.5)', point(cx, baseY, -hw, hh, h), point(cx, baseY, hw, hh, h), 1);
      line(ctx, 'rgba(255, 233, 190, 0.14)', point(cx, baseY, -hw, hh, h + 1), point(cx, baseY, hw, hh, h + 1), 0.7);
    }
  });
  const rf = [
    point(cx, baseY, hw, -hh),
    point(cx, baseY, hw, hh),
    point(cx, baseY, hw, hh, height),
    point(cx, baseY, hw, -hh, height),
  ];
  clipped(ctx, rf, () => {
    for (let i = 1; i <= rows; i++) {
      const h = (height * i) / (rows + 1);
      line(ctx, 'rgba(25, 15, 8, 0.55)', point(cx, baseY, hw, -hh, h), point(cx, baseY, hw, hh, h), 1);
    }
  });
  line(ctx, left, point(cx, baseY, -hw, hh, height), point(cx, baseY, hw, hh, height), 1);
  line(ctx, right, point(cx, baseY, hw, -hh, height), point(cx, baseY, hw, hh, height), 1);
}

export function stoneWalls(
  ctx: Ctx,
  cx: number,
  baseY: number,
  hw: number,
  hh: number,
  height: number,
  left: string,
  right: string,
): void {
  const lf = [
    point(cx, baseY, -hw, hh),
    point(cx, baseY, hw, hh),
    point(cx, baseY, hw, hh, height),
    point(cx, baseY, -hw, hh, height),
  ];
  clipped(ctx, lf, () => {
    for (let row = 1; row < 5; row++) {
      const h = (height * row) / 5;
      line(ctx, 'rgba(35, 30, 24, 0.45)', point(cx, baseY, -hw, hh, h), point(cx, baseY, hw, hh, h), 1);
      const offset = row % 2 === 0 ? 0.2 : 0.42;
      for (let i = 0; i < 3; i++) {
        const u = -hw + offset + i * 0.45;
        line(ctx, 'rgba(35, 30, 24, 0.35)', point(cx, baseY, u, hh, h - height / 5), point(cx, baseY, u, hh, h), 0.8);
      }
    }
  });
  const rf = [
    point(cx, baseY, hw, -hh),
    point(cx, baseY, hw, hh),
    point(cx, baseY, hw, hh, height),
    point(cx, baseY, hw, -hh, height),
  ];
  clipped(ctx, rf, () => {
    for (let row = 1; row < 5; row++) {
      const h = (height * row) / 5;
      line(ctx, 'rgba(20, 16, 12, 0.55)', point(cx, baseY, hw, -hh, h), point(cx, baseY, hw, hh, h), 1);
      for (let i = 0; i < 3; i++) {
        const v = -hh + (row % 2 === 0 ? 0.15 : 0.35) + i * 0.42;
        line(ctx, 'rgba(20, 16, 12, 0.4)', point(cx, baseY, hw, v, h - height / 5), point(cx, baseY, hw, v, h), 0.8);
      }
    }
  });
  line(ctx, left, point(cx, baseY, -hw, hh, height), point(cx, baseY, hw, hh, height), 1);
  line(ctx, right, point(cx, baseY, hw, -hh, height), point(cx, baseY, hw, hh, height), 1);
}

export function leftDoor(
  ctx: Ctx,
  cx: number,
  baseY: number,
  hh: number,
  u1: number,
  u2: number,
  height: number,
  frame = '#3b2412',
  leaf = '#6b4424',
): void {
  const outer = [
    point(cx, baseY, u1 - 0.04, hh),
    point(cx, baseY, u2 + 0.04, hh),
    point(cx, baseY, u2 + 0.04, hh, height + 2),
    point(cx, baseY, u1 - 0.04, hh, height + 2),
  ];
  face(ctx, frame, outer, false);
  const inner = [
    point(cx, baseY, u1, hh - 0.01),
    point(cx, baseY, u2, hh - 0.01),
    point(cx, baseY, u2, hh - 0.01, height),
    point(cx, baseY, u1, hh - 0.01, height),
  ];
  face(ctx, leaf, inner);
  clipped(ctx, inner, () => {
    for (let i = 1; i < 4; i++) {
      const u = u1 + ((u2 - u1) * i) / 4;
      line(ctx, 'rgba(30, 17, 8, 0.6)', point(cx, baseY, u, hh), point(cx, baseY, u, hh, height), 1);
    }
    const mid = (u1 + u2) / 2;
    line(
      ctx,
      'rgba(35, 20, 10, 0.55)',
      point(cx, baseY, u1, hh, height * 0.38),
      point(cx, baseY, u2, hh, height * 0.38),
      1.2,
    );
    line(
      ctx,
      'rgba(255, 220, 150, 0.2)',
      point(cx, baseY, u1, hh, height * 0.8),
      point(cx, baseY, u2, hh, height * 0.8),
      0.7,
    );
    px(
      ctx,
      '#e6b54a',
      point(cx, baseY, mid + (u2 - u1) * 0.28, hh, height * 0.5).x,
      point(cx, baseY, mid + (u2 - u1) * 0.28, hh, height * 0.5).y,
      2,
      2,
    );
    px(
      ctx,
      '#3a2312',
      point(cx, baseY, mid + (u2 - u1) * 0.28, hh, height * 0.5).x + 2,
      point(cx, baseY, mid + (u2 - u1) * 0.28, hh, height * 0.5).y,
      1,
      1,
    );
  });
}

export function rightWindow(
  ctx: Ctx,
  cx: number,
  baseY: number,
  hw: number,
  v1: number,
  v2: number,
  bottom: number,
  height: number,
  glow = true,
): void {
  const frame = [
    point(cx, baseY, hw, v1 - 0.03, bottom - 2),
    point(cx, baseY, hw, v2 + 0.03, bottom - 2),
    point(cx, baseY, hw, v2 + 0.03, bottom + height + 2),
    point(cx, baseY, hw, v1 - 0.03, bottom + height + 2),
  ];
  face(ctx, '#3a2414', frame, false);
  const pane = [
    point(cx, baseY, hw - 0.01, v1, bottom),
    point(cx, baseY, hw - 0.01, v2, bottom),
    point(cx, baseY, hw - 0.01, v2, bottom + height),
    point(cx, baseY, hw - 0.01, v1, bottom + height),
  ];
  face(ctx, glow ? '#ffd15c' : '#2c3a42', pane);
  clipped(ctx, pane, () => {
    px(
      ctx,
      '#fff1b0',
      point(cx, baseY, hw, v1, bottom + height - 1).x,
      point(cx, baseY, hw, v1, bottom + height - 1).y,
      3,
      2,
    );
    const mid = (v1 + v2) / 2;
    line(ctx, '#402915', point(cx, baseY, hw, mid, bottom), point(cx, baseY, hw, mid, bottom + height), 1);
    line(
      ctx,
      '#402915',
      point(cx, baseY, hw, v1, bottom + height / 2),
      point(cx, baseY, hw, v2, bottom + height / 2),
      1,
    );
  });
}

export function leftWindow(
  ctx: Ctx,
  cx: number,
  baseY: number,
  hh: number,
  u1: number,
  u2: number,
  bottom: number,
  height: number,
  glow = true,
): void {
  const frame = [
    point(cx, baseY, u1 - 0.03, hh, bottom - 2),
    point(cx, baseY, u2 + 0.03, hh, bottom - 2),
    point(cx, baseY, u2 + 0.03, hh, bottom + height + 2),
    point(cx, baseY, u1 - 0.03, hh, bottom + height + 2),
  ];
  face(ctx, '#3a2414', frame, false);
  const pane = [
    point(cx, baseY, u1, hh - 0.01, bottom),
    point(cx, baseY, u2, hh - 0.01, bottom),
    point(cx, baseY, u2, hh - 0.01, bottom + height),
    point(cx, baseY, u1, hh - 0.01, bottom + height),
  ];
  face(ctx, glow ? '#ffd15c' : '#2c3a42', pane);
  clipped(ctx, pane, () => {
    px(
      ctx,
      '#fff1b0',
      point(cx, baseY, u2, hh, bottom + height - 1).x - 1,
      point(cx, baseY, u2, hh, bottom + height - 1).y,
      2,
      2,
    );
    const mid = (u1 + u2) / 2;
    line(ctx, '#402915', point(cx, baseY, mid, hh, bottom), point(cx, baseY, mid, hh, bottom + height), 1);
    line(
      ctx,
      '#402915',
      point(cx, baseY, u1, hh, bottom + height / 2),
      point(cx, baseY, u2, hh, bottom + height / 2),
      1,
    );
  });
}

export function chimney(
  ctx: Ctx,
  cx: number,
  baseY: number,
  u: number,
  v: number,
  bottomHeight: number,
  height: number,
  brick = false,
): Pt {
  const box = isoBox(ctx, {
    cx,
    baseY: baseY - bottomHeight,
    hw: 0.13,
    hh: 0.1,
    height,
    left: brick ? '#87462f' : '#6c6255',
    right: brick ? '#61301f' : '#544b40',
    top: brick ? '#a35c3f' : '#83786a',
  });
  px(ctx, '#2f251c', box.w1.x, box.w1.y - 1, Math.max(1, box.e1.x - box.w1.x), 2);
  return point(cx, baseY, u, v, bottomHeight + height);
}
