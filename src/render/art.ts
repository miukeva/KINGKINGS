import { BUILDINGS, type BuildingId, type FieldBuildingId } from '../data/buildings';
import type { Terrain } from '../sim/map';

import { createBuildingIcons, createBuildingSprites, type SpriteMeta } from './buildings';
import { createExtraIcons, type ExtraIconId } from './extraIcons';
import type { IconId } from './icons';
import { createIcons } from './icons';

export const TILE_W = 32;
export const TILE_H = 16;

type Ctx = CanvasRenderingContext2D;

export type Sex = 'L' | 'P';

export interface Art {
  tiles: Record<Terrain, HTMLCanvasElement[]>;
  tree: HTMLCanvasElement[];
  buildings: Record<BuildingId, HTMLCanvasElement>;
  fields: Record<FieldBuildingId, HTMLCanvasElement>;
  millSails: HTMLCanvasElement;
  millHub: { x: number; y: number };
  smokeAnchors: Partial<Record<BuildingId, { x: number; y: number }>>;
  characters: Record<Sex, HTMLCanvasElement[]>;
  icons: Record<IconId, string>;
  extra: Record<ExtraIconId, string>;
  buildingIcons: Record<BuildingId, string>;
}

/** Salinan kanvas yang diwarnai (hanya piksel berisi) untuk varian musim. */
export function tintCanvas(src: HTMLCanvasElement, color: string, alpha: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(src.width, src.height);
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, src.width, src.height);
  return canvas;
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function px(ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x + seed * 131, 374761393) ^ Math.imul(y + 7, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
}

function mixHex(a: string, b: string, t: number): [number, number, number] {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return [
    Math.round(ca[0] + (cb[0] - ca[0]) * t),
    Math.round(ca[1] + (cb[1] - ca[1]) * t),
    Math.round(ca[2] + (cb[2] - ca[2]) * t),
  ];
}

function makeTile(base: string, light: string, dark: string, variant: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(TILE_W, TILE_H);
  const img = ctx.createImageData(TILE_W, TILE_H);
  const darkMix = mixHex(base, dark, 0.7);
  for (let y = 0; y < TILE_H; y++) {
    for (let x = 0; x < TILE_W; x++) {
      const dx = (x + 0.5 - TILE_W / 2) / (TILE_W / 2);
      const dy = (y + 0.5 - TILE_H / 2) / (TILE_H / 2);
      if (Math.abs(dx) + Math.abs(dy) > 1) continue;
      const n = hash2(x, y, variant);
      let rgb = hexToRgb(n < 0.12 ? light : n > 0.85 ? dark : base);
      if (dy > 0.35) rgb = mixHex(`#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`, dark, 0.22);
      if (dy < -0.45) rgb = mixHex(`#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`, light, 0.2);
      if (n > 0.96) rgb = darkMix;
      const index = (y * TILE_W + x) * 4;
      img.data[index] = rgb[0];
      img.data[index + 1] = rgb[1];
      img.data[index + 2] = rgb[2];
      img.data[index + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function makeGrassTile(variant: number): HTMLCanvasElement {
  const canvas = makeTile('#4f7d37', '#6b9d4b', '#345923', variant);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  for (let i = 0; i < 9; i++) {
    const a = hash2(i, variant, 11) * 1.2 - 0.6;
    const b = hash2(i, variant, 23) * 0.5 - 0.25;
    if (Math.abs(a) + Math.abs(b) > 0.82) continue;
    const x = Math.round(TILE_W / 2 + a * (TILE_W / 2));
    const y = Math.round(TILE_H / 2 + b * (TILE_H / 2));

    px(ctx, '#7ba955', x, y - 1);
    px(ctx, '#345923', x, y);

    if (variant === 1 && i === 2) {
      px(ctx, '#fffde0', x, y - 2);
      px(ctx, '#f5d547', x, y - 1);
    } else if (variant === 1 && i === 5) {
      px(ctx, '#c69ee0', x, y - 2);
      px(ctx, '#8e63a8', x, y - 1);
    } else if (variant === 2 && i === 3) {
      px(ctx, '#e04f44', x, y - 2);
      px(ctx, '#ffd84d', x, y - 1);
    } else if (variant === 0 && i === 4) {
      px(ctx, '#a39a86', x, y);
      px(ctx, '#615a4d', x + 1, y);
    }
  }
  return canvas;
}

function makeDirtTile(variant: number): HTMLCanvasElement {
  const canvas = makeTile('#8a6d47', '#a2855a', '#644e32', variant);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  for (let i = 0; i < 7; i++) {
    const a = hash2(i, variant, 19) * 1.1 - 0.55;
    const b = hash2(i, variant, 37) * 0.45 - 0.22;
    if (Math.abs(a) + Math.abs(b) > 0.8) continue;
    const x = Math.round(TILE_W / 2 + a * (TILE_W / 2));
    const y = Math.round(TILE_H / 2 + b * (TILE_H / 2));
    px(ctx, '#b09362', x, y);
    px(ctx, '#4f3c26', x + 1, y + 1);
  }
  return canvas;
}

function makeWaterTile(variant: number): HTMLCanvasElement {
  const canvas = makeTile('#2a607c', '#3b7d9e', '#1b4559', variant);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const ripples = [
    { x: 10 + variant * 3, y: 5 },
    { x: 16 - variant * 2, y: 9 },
    { x: 22 + variant, y: 11 },
  ];
  for (const r of ripples) {
    px(ctx, 'rgba(255,255,255,0.4)', r.x, r.y, 3, 1);
    px(ctx, '#69b3d4', r.x - 1, r.y, 1, 1);
    px(ctx, '#15394b', r.x, r.y + 1, 3, 1);
  }
  return canvas;
}

function makeForestTile(variant: number): HTMLCanvasElement {
  const canvas = makeTile('#3c5f2b', '#507b38', '#28401b', variant);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  for (let i = 0; i < 7; i++) {
    const a = hash2(i, variant, 53) * 1.0 - 0.5;
    const b = hash2(i, variant, 67) * 0.4 - 0.2;
    const x = Math.round(TILE_W / 2 + a * (TILE_W / 2));
    const y = Math.round(TILE_H / 2 + b * (TILE_H / 2));
    px(ctx, i % 2 === 0 ? '#5f8740' : '#54402a', x, y);
  }
  return canvas;
}

function makeRoadTile(variant: number): HTMLCanvasElement {
  const canvas = makeTile('#a98a5b', '#c2a474', '#80653f', variant);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Alur roda gerobak.
  ctx.strokeStyle = 'rgba(92, 68, 40, 0.35)';
  ctx.lineWidth = 1;
  for (const offset of [-4, 3]) {
    ctx.beginPath();
    ctx.moveTo(6, 10 + offset);
    ctx.lineTo(26, 4 + offset);
    ctx.stroke();
  }

  // Batu kerikil dan balok batu bulat.
  for (let i = 0; i < 6; i++) {
    const a = hash2(i, variant, 73) * 1.0 - 0.5;
    const b = hash2(i, variant, 79) * 0.42 - 0.21;
    const x = Math.round(TILE_W / 2 + a * (TILE_W / 2));
    const y = Math.round(TILE_H / 2 + b * (TILE_H / 2));
    if (i % 3 === 0) {
      px(ctx, '#d2b98a', x, y, 2, 1);
      px(ctx, '#7a5d38', x + 2, y + 1, 1, 1);
    } else {
      px(ctx, '#94764a', x, y);
      px(ctx, '#c8ad7c', x, y - 1);
    }
  }

  // Rumput liar di tepi jalan.
  px(ctx, '#527d34', 2 + variant * 2, 8);
  px(ctx, '#527d34', 27 - variant, 7);
  return canvas;
}

function makeTree(variant: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(30, 40);
  const cx = 15;

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, 36, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  px(ctx, '#3a2414', cx - 2, 24, 5, 12);
  px(ctx, '#54361e', cx - 1, 23, 3, 12);
  px(ctx, '#6e4728', cx, 23, 1, 12);
  px(ctx, '#3a2414', cx - 4, 34, 2, 2);
  px(ctx, '#3a2414', cx + 3, 34, 2, 2);

  const leafLayers = [
    { cy: 24, rx: 12, ry: 7, baseCol: '#28501d', midCol: '#3a6b29', hiCol: '#5d9440' },
    { cy: 16, rx: 11, ry: 8, baseCol: '#2f5722', midCol: '#43772f', hiCol: '#68a648' },
    { cy: 8, rx: 8, ry: 7, baseCol: '#365f27', midCol: '#4e8538', hiCol: '#75b551' },
  ];

  for (const l of leafLayers) {
    ctx.fillStyle = l.baseCol;
    ctx.beginPath();
    ctx.ellipse(cx, l.cy + 1, l.rx, l.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = l.midCol;
    ctx.beginPath();
    ctx.ellipse(cx - 1, l.cy, l.rx - 1, l.ry - 1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = l.hiCol;
    ctx.beginPath();
    ctx.ellipse(cx - 2, l.cy - 2, l.rx - 4, l.ry - 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (variant === 1) {
    px(ctx, '#d6453d', cx - 5, 15, 2, 2);
    px(ctx, '#d6453d', cx + 4, 19, 2, 2);
    px(ctx, '#d6453d', cx - 1, 10, 2, 2);
  }

  return canvas;
}

function makeMillSails(): HTMLCanvasElement {
  const size = 46;
  const { canvas, ctx } = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  for (let rot = 0; rot < 4; rot++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rot * Math.PI) / 2);

    px(ctx, '#3d2816', -1, -20, 2, 20);
    px(ctx, '#634426', 0, -20, 1, 20);

    px(ctx, '#2c1a0d', 1, -19, 7, 15);
    px(ctx, '#f0e6ce', 1, -19, 6, 14);
    px(ctx, '#d6c6a5', 1, -19, 1, 14);
    px(ctx, '#785b3a', 1, -15, 6, 1);
    px(ctx, '#785b3a', 1, -10, 6, 1);
    px(ctx, '#785b3a', 1, -5, 6, 1);

    ctx.restore();
  }

  px(ctx, '#24170d', cx - 3, cy - 3, 6, 6);
  px(ctx, '#c49e5d', cx - 2, cy - 2, 4, 4);
  px(ctx, '#6b4a25', cx - 1, cy - 1, 2, 2);
  return canvas;
}

function makeFarmField(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(TILE_W, TILE_H);

  for (let y = 0; y < TILE_H; y++) {
    const t = Math.abs((y + 0.5 - TILE_H / 2) / (TILE_H / 2));
    const half = (TILE_W / 2) * (1 - t);
    if (half <= 0) continue;
    ctx.fillStyle = '#5e4727';
    ctx.fillRect(TILE_W / 2 - half, y, half * 2, 1);
  }

  for (let i = 0; i < 18; i++) {
    const a = hash2(i, 3, 41) * 1.15 - 0.58;
    const b = hash2(i, 5, 43) * 0.65 - 0.32;
    if (Math.abs(a) + Math.abs(b) > 0.82) continue;
    const x = Math.round(TILE_W / 2 + a * (TILE_W / 2));
    const y = Math.round(TILE_H / 2 + b * (TILE_H / 2));

    px(ctx, '#907226', x, y, 1, 2);
    px(ctx, '#f0ca48', x, y - 2, 1, 2);
    px(ctx, '#fff18a', x, y - 3, 1, 1);
    px(ctx, '#d49b28', x - 1, y - 1, 1, 1);
  }

  // Galengan tanah yang lebih gelap.
  for (let k = 0; k < 3; k++) {
    const y = 5 + k * 3;
    ctx.strokeStyle = 'rgba(65, 46, 24, 0.55)';
    ctx.beginPath();
    ctx.moveTo(7, y);
    ctx.lineTo(25, y + 1);
    ctx.stroke();
  }
  return canvas;
}

function makeOrchardField(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(TILE_W, TILE_H);

  for (let y = 0; y < TILE_H; y++) {
    const t = Math.abs((y + 0.5 - TILE_H / 2) / (TILE_H / 2));
    const half = (TILE_W / 2) * (1 - t);
    if (half <= 0) continue;
    ctx.fillStyle = '#557336';
    ctx.fillRect(TILE_W / 2 - half, y, half * 2, 1);
  }

  const trees: [number, number][] = [
    [8, 9],
    [17, 11],
    [24, 8],
  ];
  for (const [x, y] of trees) {
    px(ctx, '#4a3018', x, y - 2, 1, 3);
    px(ctx, '#3d6a2c', x - 2, y - 5, 5, 4);
    px(ctx, '#5d9440', x - 1, y - 6, 3, 3);
    px(ctx, '#c8473a', x + 1, y - 4, 1, 1);
    px(ctx, '#c8473a', x - 1, y - 3, 1, 1);
  }
  return canvas;
}

function makeGardenField(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(TILE_W, TILE_H);

  // Tanah gembur dengan bedengan sayur.
  for (let y = 0; y < TILE_H; y++) {
    const t = Math.abs((y + 0.5 - TILE_H / 2) / (TILE_H / 2));
    const half = (TILE_W / 2) * (1 - t);
    if (half <= 0) continue;
    ctx.fillStyle = '#5b4428';
    ctx.fillRect(TILE_W / 2 - half, y, half * 2, 1);
  }

  for (let row = 0; row < 3; row++) {
    const y = 5 + row * 3;
    ctx.strokeStyle = 'rgba(48, 33, 18, 0.6)';
    ctx.beginPath();
    ctx.moveTo(8, y + 1);
    ctx.lineTo(24, y);
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
      const x = 9 + i * 3 + (row % 2);
      px(ctx, '#6b4a26', x, y - 1, 1, 1);
      px(ctx, '#4f8a35', x - 1, y - 2, 3, 1);
      px(ctx, '#7dbb4e', x, y - 3, 1, 1);
      if ((i + row) % 2 === 0) px(ctx, '#e07f2e', x + 1, y - 1, 1, 1);
    }
  }

  return canvas;
}

/* ------------------------------------------------------------------ */
/* Warga: siluet pria dan wanita berbeda                               */
/* ------------------------------------------------------------------ */

const MALE_MAP = [
  '.....hhhhh.....',
  '....hhhhhhh....',
  '....hhhhhhh....',
  '....hsssssh....',
  '....hsesesh....',
  '.....sssss.....',
  '.....sssss.....',
  '....ttttttt....',
  '...ttttttttt...',
  '...ttttttttt...',
  '..sttttttttts..',
  '...ttttttttt...',
  '...ttttttttt...',
  '...ppppppppp...',
  '...ppp...ppp...',
  '...ppp...ppp...',
  '...bbb...bbb...',
];

const FEMALE_MAP = [
  '.....hhhhh.....',
  '....hhhhhhh....',
  '...hhhhhhhhh...',
  '...hhssssshh...',
  '...hhseseshh...',
  '...hhssssshh...',
  '.....sssss.....',
  '....ttttttt....',
  '...ttttttttt...',
  '..sttttttttts..',
  '..sttttttttts..',
  '...ttttttttt...',
  '...ttwwwwwtt...',
  '..tttwwwwwttt..',
  '..tttwwwwwttt..',
  '..ttttttttttt..',
  '...bbb...bbb...',
];

export const TUNICS = ['#8e382b', '#2d527c', '#436d39', '#6b3b77', '#87602e', '#2a6963', '#a34b5f', '#3f5b8a'];

const HAIRS = ['#291a10', '#54331d', '#8a623a', '#c29b4e', '#3b2f2f', '#757270', '#6b2f1b'];

function makeCharacter(sex: Sex, tunic: string, variant: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(15, 17);
  const hair = HAIRS[variant % HAIRS.length];
  const map = sex === 'L' ? MALE_MAP : FEMALE_MAP;

  const palette: Record<string, string> = {
    h: hair,
    s: sex === 'L' ? '#e9bd92' : '#f2cba6',
    e: '#22150d',
    t: tunic,
    w: sex === 'P' ? '#efe4cc' : tunic,
    p: '#3a2c1e',
    b: '#1c130d',
  };

  for (let y = 0; y < map.length; y++) {
    const row = map[y];
    for (let x = 0; x < row.length; x++) {
      const key = row[x];
      const color = palette[key];
      if (color) px(ctx, color, x, y);
    }
  }

  // Gesper sabuk kuningan dan kilau kain.
  px(ctx, '#e6be57', 6, 12, 3, 1);
  px(ctx, sex === 'L' ? '#b9a184' : '#d7b9a0', 5, 9, 1, 1);

  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(7, 16, 4.5, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

export function createArt(): Art {
  const tiles: Record<Terrain, HTMLCanvasElement[]> = {
    rumput: [0, 1, 2].map((v) => makeGrassTile(v)),
    tanah: [0, 1, 2].map((v) => makeDirtTile(v)),
    air: [0, 1, 2].map((v) => makeWaterTile(v)),
    hutan: [0, 1, 2].map((v) => makeForestTile(v)),
    jalan: [0, 1, 2].map((v) => makeRoadTile(v)),
  };

  const sprites = createBuildingSprites();
  const buildings = {} as Record<BuildingId, HTMLCanvasElement>;
  const smokeAnchors: Partial<Record<BuildingId, SpriteMeta['smoke']>> = {};
  let millHub = { x: 0, y: 0 };
  for (const id of Object.keys(BUILDINGS) as BuildingId[]) {
    const sprite = sprites[id];
    buildings[id] = sprite.canvas;
    if (sprite.meta.smoke) smokeAnchors[id] = sprite.meta.smoke;
    if (sprite.meta.millHub) millHub = sprite.meta.millHub;
  }

  const characters: Record<Sex, HTMLCanvasElement[]> = {
    L: TUNICS.map((t, i) => makeCharacter('L', t, i % HAIRS.length)),
    P: TUNICS.map((t, i) => makeCharacter('P', t, (i + 3) % HAIRS.length)),
  };

  return {
    tiles,
    tree: [makeTree(0), makeTree(1)],
    buildings,
    fields: {
      farm: makeFarmField(),
      orchard: makeOrchardField(),
      garden: makeGardenField(),
    },
    millSails: makeMillSails(),
    millHub,
    smokeAnchors,
    characters,
    icons: createIcons(),
    extra: createExtraIcons(),
    buildingIcons: createBuildingIcons(),
  };
}
