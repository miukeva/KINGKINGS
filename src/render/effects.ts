/**
 * Sprite efek pra-render.
 *
 * Canvas 2D tidak punya cache gradien: `createRadialGradient` selalu membuat
 * objek baru. Pada renderer ini gradien dipakai puluhan kali per frame
 * (satu per bangunan untuk cahaya jendela, satu per warga saat membawa
 * lentera, lima untuk bayangan awan). Menggambar gradien yang sama berulang
 * kali jauh lebih mahal daripada menggambar satu sprite sekali lalu
 * mengecatnya.
 */

type Ctx = CanvasRenderingContext2D;

function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia');
  return { canvas, ctx };
}

/** Membuat sprite gradien radial yang berpusat di tengah kanvas. */
export function makeRadialSprite(size: number, stops: { offset: number; color: string }[]): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size);
  const r = size / 2;
  const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
  for (const stop of stops) grad.addColorStop(stop.offset, stop.color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** Cahaya hangat dari jendela bangunan pada malam hari. */
export const WINDOW_GLOW = /* @__PURE__ */ makeRadialSprite(64, [
  { offset: 0, color: 'rgba(255, 200, 90, 0.32)' },
  { offset: 0.6, color: 'rgba(240, 150, 40, 0.12)' },
  { offset: 1, color: 'rgba(240, 150, 40, 0)' },
]);

/** Cahaya lentera kecil yang dibawa warga pada malam hari. */
export const LANTERN_GLOW = /* @__PURE__ */ makeRadialSprite(32, [
  { offset: 0, color: 'rgba(255, 215, 110, 0.45)' },
  { offset: 1, color: 'rgba(255, 215, 110, 0)' },
]);

/** Bayangan awan lembut yang melintas di atas peta. */
export const CLOUD_SHADOW = /* @__PURE__ */ makeRadialSprite(360, [
  { offset: 0, color: 'rgba(10, 24, 30, 1)' },
  { offset: 0.6, color: 'rgba(10, 24, 30, 0.55)' },
  { offset: 1, color: 'rgba(10, 24, 30, 0)' },
]);
