/** Ikon piksel tambahan untuk musim, cuaca, titah, dan alat tampilan. */
export type ExtraIconId =
  'semi' | 'panas' | 'gugur' | 'dingin' | 'hujan' | 'awan' | 'salju' | 'scroll' | 'eye' | 'coinbag';

type Ctx = CanvasRenderingContext2D;

function icon(draw: (ctx: Ctx) => void): string {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  return canvas.toDataURL();
}

function r(ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function cloud(ctx: Ctx, base: string, light: string, y = 5): void {
  r(ctx, base, 3, y + 3, 11, 4);
  r(ctx, base, 5, y + 1, 5, 3);
  r(ctx, base, 9, y, 4, 4);
  r(ctx, light, 5, y + 1, 4, 1);
  r(ctx, light, 9, y, 3, 1);
}

export function createExtraIcons(): Record<ExtraIconId, string> {
  return {
    semi: icon((c) => {
      r(c, '#4f8a35', 7, 8, 2, 7);
      r(c, '#6aa84a', 9, 11, 3, 2);
      for (const [x, y] of [
        [7, 2],
        [4, 5],
        [10, 5],
        [7, 8],
      ] as [number, number][])
        r(c, '#f2a9c4', x, y, 3, 3);
      r(c, '#f8d3e0', 7, 5, 3, 3);
      r(c, '#f2c94c', 7, 5, 2, 2);
    }),
    panas: icon((c) => {
      for (const [x, y, w, h] of [
        [7, 0, 2, 3],
        [7, 13, 2, 3],
        [0, 7, 3, 2],
        [13, 7, 3, 2],
        [2, 2, 2, 2],
        [12, 2, 2, 2],
        [2, 12, 2, 2],
        [12, 12, 2, 2],
      ] as number[][]) {
        r(c, '#f5c542', x, y, w, h);
      }
      r(c, '#f5c542', 4, 4, 8, 8);
      r(c, '#ffe27a', 5, 4, 6, 7);
      r(c, '#fff3b0', 5, 5, 3, 2);
    }),
    gugur: icon((c) => {
      r(c, '#8a4a1f', 7, 10, 2, 5);
      r(c, '#d9772a', 5, 3, 6, 9);
      r(c, '#e8a43a', 3, 5, 3, 5);
      r(c, '#e8a43a', 10, 5, 3, 5);
      r(c, '#b9531f', 7, 3, 1, 9);
      r(c, '#f2c26a', 6, 4, 1, 2);
    }),
    dingin: icon((c) => {
      r(c, '#cfe8f8', 7, 1, 2, 14);
      r(c, '#cfe8f8', 1, 7, 14, 2);
      for (const [x, y] of [
        [3, 3],
        [11, 3],
        [3, 11],
        [11, 11],
        [4, 4],
        [10, 4],
        [4, 10],
        [10, 10],
      ] as number[][])
        r(c, '#e8f4fc', x, y, 2, 2);
      r(c, '#ffffff', 7, 7, 2, 2);
    }),
    hujan: icon((c) => {
      cloud(c, '#7d8ca3', '#a6b4c8', 1);
      for (const [x, y] of [
        [4, 11],
        [8, 12],
        [11, 10],
      ] as number[][])
        r(c, '#5ca5f5', x, y, 1, 3);
    }),
    awan: icon((c) => cloud(c, '#c5ccd8', '#eef1f6', 4)),
    salju: icon((c) => {
      cloud(c, '#aab6c8', '#d8e0ec', 1);
      for (const [x, y] of [
        [4, 11],
        [8, 13],
        [11, 11],
      ] as number[][])
        r(c, '#ffffff', x, y, 2, 2);
    }),
    scroll: icon((c) => {
      r(c, '#8a6a3a', 3, 1, 10, 2);
      r(c, '#8a6a3a', 3, 13, 10, 2);
      r(c, '#efe0b8', 4, 3, 8, 10);
      r(c, '#d6c28f', 4, 3, 1, 10);
      for (const y of [5, 7, 9, 11]) r(c, '#7a6340', 6, y, 5, 1);
    }),
    eye: icon((c) => {
      r(c, '#d4af37', 2, 7, 12, 2);
      r(c, '#d4af37', 4, 5, 8, 6);
      r(c, '#f0e8d5', 5, 6, 6, 4);
      r(c, '#3a6ea5', 6, 6, 4, 4);
      r(c, '#10151c', 7, 7, 2, 2);
    }),
    coinbag: icon((c) => {
      r(c, '#8a5c30', 5, 2, 6, 3);
      r(c, '#b8873f', 3, 5, 10, 9);
      r(c, '#d6a85a', 4, 6, 3, 6);
      r(c, '#f5c542', 7, 8, 4, 4);
      r(c, '#fff0a8', 8, 9, 1, 1);
    }),
  };
}
