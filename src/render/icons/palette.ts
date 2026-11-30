import type { Ctx } from './types';

/**
 * Palet warna tunggal untuk seluruh ikon.
 *
 * Satu palet menjaga gaya visual konsisten antar ikon dan memudahkan
 * penyesuaian tema di satu tempat saja.
 */
export const C = {
  out: '#171009',
  outSoft: '#2c2013',
  gold: '#d7ac48',
  goldHi: '#ffe28d',
  goldDk: '#8a641c',
  cream: '#f3e7ce',
  creamDk: '#cbb997',
  wood: '#8a5a2e',
  woodDk: '#523417',
  woodHi: '#bd8547',
  steel: '#c4cdd5',
  steelDk: '#77828c',
  red: '#b84438',
  redHi: '#e6755f',
  redDk: '#6d241c',
  pink: '#d77a9a',
  pinkHi: '#f0a9c1',
  green: '#5f9c47',
  greenHi: '#92c870',
  greenDk: '#315c26',
  blue: '#4d7fb8',
  blueHi: '#8bb9e6',
  blueDk: '#284a71',
  white: '#fffbf2',
} as const;

/** Buat kanvas 20x20 baru yang siap untuk menggambar ikon. */
export function canvas(): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const el = document.createElement('canvas');
  el.width = 20;
  el.height = 20;
  const ctx = el.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia');
  ctx.imageSmoothingEnabled = false;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return { canvas: el, ctx };
}

/** Isi satu blok piksel. */
export function px(ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

/** Isi persegi panjang dengan garis luar gelap opsional. */
export function rect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number, outline = true): void {
  if (outline) {
    ctx.fillStyle = C.out;
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  }
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Isi poligon tertutup dengan garis luar gelap opsional. */
export function poly(ctx: Ctx, color: string, points: [number, number][], outline = true): void {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  if (outline) {
    ctx.strokeStyle = C.out;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.fill();
}

/** Gambar garis polyline. */
export function stroke(ctx: Ctx, color: string, points: [number, number][], width = 1): void {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

/** Isi lingkaran dengan garis luar gelap opsional. */
export function circle(ctx: Ctx, color: string, cx: number, cy: number, r: number, outline = true): void {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  if (outline) {
    ctx.strokeStyle = C.out;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.fill();
}

/** Cincin donat: garis luar gelap, garis dalam berwarna, lalu lubang. */
export function ring(ctx: Ctx, color: string, cx: number, cy: number, outer: number, inner: number): void {
  ctx.beginPath();
  ctx.arc(cx, cy, outer, 0, Math.PI * 2);
  ctx.strokeStyle = C.out;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, outer, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#0000';
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fillStyle = C.out;
  ctx.fill();
}

/** Hati bergaya pixel-art. */
export function heart(ctx: Ctx, color: string, cx: number, cy: number, size: number): void {
  const s = size;
  poly(
    ctx,
    color,
    [
      [cx, cy + s],
      [cx - s, cy],
      [cx - s * 0.9, cy - s * 0.6],
      [cx - s * 0.45, cy - s],
      [cx, cy - s * 0.45],
      [cx + s * 0.45, cy - s],
      [cx + s * 0.9, cy - s * 0.6],
      [cx + s, cy],
    ],
    true,
  );
}
