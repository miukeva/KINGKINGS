import type { BuildingId } from '../../data/buildings';

import { face, line, makeCanvas, px } from './primitives';
import type { Ctx } from './types';

/**
 * Ikon bangunan 24px untuk kartu build bar dan daftar.
 *
 * Ikon digambar dengan gaya datar (bukan isometrik) agar tetap terbaca
 * pada ukuran kecil di panel antarmuka.
 */

export function buildingIconCanvas(): { canvas: HTMLCanvasElement; ctx: Ctx } {
  return makeCanvas(24, 24);
}

export function iconHouse(ctx: Ctx, cx: number): void {
  face(ctx, '#b14b32', [
    { x: cx - 9, y: 11 },
    { x: cx, y: 4 },
    { x: cx + 9, y: 11 },
  ]);
  face(ctx, '#ebdfc4', [
    { x: cx - 7, y: 11 },
    { x: cx + 7, y: 11 },
    { x: cx + 7, y: 19 },
    { x: cx - 7, y: 19 },
  ]);
  px(ctx, '#4a2e17', cx - 7, 11, 14, 1);
  px(ctx, '#4a2e17', cx - 2, 13, 4, 6);
  px(ctx, '#ffd15c', cx + 2, 13, 2, 2);
  px(ctx, '#3a2014', cx + 3, 4, 2, 5);
}

export function iconCottage(ctx: Ctx, cx: number): void {
  face(ctx, '#b0843f', [
    { x: cx - 9, y: 10 },
    { x: cx, y: 3 },
    { x: cx + 9, y: 10 },
  ]);
  face(ctx, '#e4d5b5', [
    { x: cx - 7, y: 10 },
    { x: cx + 7, y: 10 },
    { x: cx + 7, y: 18 },
    { x: cx - 7, y: 18 },
  ]);
  px(ctx, '#4a2e17', cx - 7, 10, 14, 1);
  px(ctx, '#5d3a1e', cx - 1, 12, 3, 6);
  px(ctx, '#ffd15c', cx + 2, 12, 2, 2);
}

export function iconFarm(ctx: Ctx, cx: number): void {
  for (let i = 0; i < 3; i++) {
    const x = cx - 6 + i * 6;
    px(ctx, '#6b4a26', x - 2, 18, 5, 3);
    line(ctx, '#6d8a3a', { x, y: 18 }, { x, y: 10 }, 1.3);
    for (let g = 0; g < 3; g++) {
      px(ctx, '#d7ac48', x - 1, 8 + g * 2, 3, 2);
      px(ctx, '#ffe28d', x - 1, 8 + g * 2, 1, 1);
    }
  }
}

export function iconOrchard(ctx: Ctx, cx: number): void {
  for (let i = 0; i < 2; i++) {
    const x = cx - 5 + i * 10;
    px(ctx, '#5a3a1d', x, 14, 2, 6);
    ctx.fillStyle = '#4a7a34';
    ctx.beginPath();
    ctx.arc(x + 1, 10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6da14a';
    ctx.beginPath();
    ctx.arc(x, 9, 3.5, 0, Math.PI * 2);
    ctx.fill();
    px(ctx, '#c8473a', x + 3, 9, 2, 2);
    px(ctx, '#c8473a', x - 1, 7, 2, 2);
  }
  px(ctx, '#6b4a26', cx - 9, 19, 18, 2);
}

export function iconMill(ctx: Ctx, cx: number): void {
  face(ctx, '#aaa18f', [
    { x: cx - 5, y: 9 },
    { x: cx + 5, y: 9 },
    { x: cx + 5, y: 20 },
    { x: cx - 5, y: 20 },
  ]);
  face(ctx, '#7a5836', [
    { x: cx - 7, y: 9 },
    { x: cx + 7, y: 9 },
    { x: cx, y: 3 },
  ]);
  px(ctx, '#3a2a1a', cx - 2, 15, 4, 5);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    line(ctx, '#e8dcc0', { x: cx, y: 11 }, { x: cx + Math.cos(a) * 7, y: 11 + Math.sin(a) * 7 }, 1.4);
    line(ctx, '#4a2e17', { x: cx, y: 11 }, { x: cx + Math.cos(a) * 7, y: 11 + Math.sin(a) * 7 }, 0.6);
  }
  px(ctx, '#4a2e17', cx - 1, 10, 2, 2);
}

export function iconBakery(ctx: Ctx, cx: number): void {
  face(ctx, '#a8462f', [
    { x: cx - 9, y: 9 },
    { x: cx + 9, y: 9 },
    { x: cx + 6, y: 3 },
    { x: cx - 6, y: 3 },
  ]);
  face(ctx, '#bd7248', [
    { x: cx - 7, y: 9 },
    { x: cx + 7, y: 9 },
    { x: cx + 7, y: 19 },
    { x: cx - 7, y: 19 },
  ]);
  px(ctx, '#3a2210', cx - 5, 12, 5, 7);
  px(ctx, '#ff7a2a', cx - 4, 15, 3, 3);
  px(ctx, '#ffd25a', cx - 3, 16, 1, 1);
  px(ctx, '#f0a95a', cx + 1, 13, 4, 2);
  px(ctx, '#f7c983', cx + 2, 16, 2, 2);
}

export function iconKitchen(ctx: Ctx, cx: number): void {
  face(ctx, '#6e5a44', [
    { x: cx - 9, y: 9 },
    { x: cx + 9, y: 9 },
    { x: cx + 6, y: 3 },
    { x: cx - 6, y: 3 },
  ]);
  face(ctx, '#b9ad92', [
    { x: cx - 7, y: 9 },
    { x: cx + 7, y: 9 },
    { x: cx + 7, y: 18 },
    { x: cx - 7, y: 18 },
  ]);
  px(ctx, '#87462f', cx - 8, 2, 3, 8);
  px(ctx, '#3a2514', cx - 2, 12, 4, 6);
  // Kuali.
  ctx.fillStyle = '#4a2e17';
  ctx.beginPath();
  ctx.ellipse(cx + 1, 20, 6, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a2c';
  ctx.beginPath();
  ctx.ellipse(cx + 1, 18.5, 5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, '#ff7a2a', cx - 1, 21, 4, 1);
}

export function iconStorehouse(ctx: Ctx, cx: number): void {
  face(ctx, '#7a5836', [
    { x: cx - 10, y: 10 },
    { x: cx + 10, y: 10 },
    { x: cx + 7, y: 4 },
    { x: cx - 7, y: 4 },
  ]);
  face(ctx, '#a37a48', [
    { x: cx - 8, y: 10 },
    { x: cx + 8, y: 10 },
    { x: cx + 8, y: 20 },
    { x: cx - 8, y: 20 },
  ]);
  px(ctx, '#5a3a1d', cx - 8, 10, 16, 1);
  px(ctx, '#3a2412', cx - 4, 11, 8, 9);
  px(ctx, '#6b4524', cx - 3, 12, 3, 8);
  px(ctx, '#6b4524', cx + 1, 12, 3, 8);
  px(ctx, '#e6b54a', cx - 1, 15, 2, 2);
}

export function iconGranary(ctx: Ctx, cx: number): void {
  face(ctx, '#b58a43', [
    { x: cx - 8, y: 9 },
    { x: cx + 8, y: 9 },
    { x: cx, y: 2 },
  ]);
  face(ctx, '#b08652', [
    { x: cx - 6, y: 9 },
    { x: cx + 6, y: 9 },
    { x: cx + 6, y: 16 },
    { x: cx - 6, y: 16 },
  ]);
  px(ctx, '#4a2e17', cx - 8, 9, 16, 1);
  px(ctx, '#8a6236', cx - 6, 16, 2, 5);
  px(ctx, '#8a6236', cx + 4, 16, 2, 5);
  px(ctx, '#3a2210', cx - 1, 11, 3, 5);
}

export function iconWoodcutter(ctx: Ctx, cx: number): void {
  face(ctx, '#6e5133', [
    { x: cx - 9, y: 9 },
    { x: cx + 9, y: 9 },
    { x: cx + 6, y: 3 },
    { x: cx - 6, y: 3 },
  ]);
  face(ctx, '#a87d4c', [
    { x: cx - 7, y: 9 },
    { x: cx + 7, y: 9 },
    { x: cx + 7, y: 18 },
    { x: cx - 7, y: 18 },
  ]);
  px(ctx, '#5a3a1d', cx - 7, 9, 14, 1);
  px(ctx, '#38220f', cx - 3, 12, 4, 6);
  px(ctx, '#6b4524', cx + 1, 11, 5, 2);
  px(ctx, '#d8b37c', cx + 5, 11, 1, 2);
  line(ctx, '#6b4524', { x: cx + 4, y: 18 }, { x: cx + 8, y: 12 }, 1.2);
  px(ctx, '#c4cdd5', cx + 7, 10, 4, 2);
}

export function iconWell(ctx: Ctx, cx: number): void {
  face(ctx, '#a8462f', [
    { x: cx - 8, y: 8 },
    { x: cx + 8, y: 8 },
    { x: cx, y: 2 },
  ]);
  px(ctx, '#4a2e17', cx - 7, 8, 1, 7);
  px(ctx, '#4a2e17', cx + 6, 8, 1, 7);
  ctx.fillStyle = '#8a8172';
  ctx.beginPath();
  ctx.ellipse(cx, 16, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#17384d';
  ctx.beginPath();
  ctx.ellipse(cx, 15, 4, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, '#4d8aa8', cx - 2, 14, 3, 1);
  px(ctx, '#5a3a1d', cx - 8, 18, 16, 1);
}

export function iconLonghouse(ctx: Ctx, cx: number): void {
  face(ctx, '#a67c3f', [
    { x: cx - 11, y: 11 },
    { x: cx + 11, y: 11 },
    { x: cx + 7, y: 5 },
    { x: cx - 7, y: 5 },
  ]);
  face(ctx, '#e6d4ae', [
    { x: cx - 9, y: 11 },
    { x: cx + 9, y: 11 },
    { x: cx + 9, y: 19 },
    { x: cx - 9, y: 19 },
  ]);
  px(ctx, '#5a3a1d', cx - 9, 11, 18, 1);
  px(ctx, '#4a2e17', cx - 6, 13, 3, 6);
  px(ctx, '#4a2e17', cx + 3, 13, 3, 6);
  px(ctx, '#ffd15c', cx - 1, 13, 2, 2);
}

export function iconManor(ctx: Ctx, cx: number): void {
  face(ctx, '#a94a32', [
    { x: cx - 9, y: 9 },
    { x: cx, y: 2 },
    { x: cx + 9, y: 9 },
  ]);
  face(ctx, '#e9dabc', [
    { x: cx - 8, y: 9 },
    { x: cx + 8, y: 9 },
    { x: cx + 8, y: 20 },
    { x: cx - 8, y: 20 },
  ]);
  px(ctx, '#5a3a1d', cx - 8, 9, 16, 1);
  px(ctx, '#5a3a1d', cx - 8, 14, 16, 1);
  for (const x of [-5, 2]) px(ctx, '#ffd15c', cx + x, 10, 2, 2);
  for (const x of [-5, 2]) px(ctx, '#ffd15c', cx + x, 16, 2, 2);
  px(ctx, '#4a2e17', cx - 1, 15, 3, 5);
}

export function iconGarden(ctx: Ctx, cx: number): void {
  px(ctx, '#5b4428', cx - 10, 18, 20, 3);
  for (let row = 0; row < 3; row++) {
    const y = 17 - row * 3;
    for (let i = 0; i < 4; i++) {
      const x = cx - 7 + i * 5 + (row % 2);
      px(ctx, '#4f8a35', x - 1, y - 2, 3, 2);
      px(ctx, '#7dbb4e', x, y - 3, 1, 1);
      if ((i + row) % 2 === 0) px(ctx, '#e07f2e', x + 1, y - 1, 1, 1);
    }
  }
}

export function iconSmokehouse(ctx: Ctx, cx: number): void {
  face(ctx, '#6d5a44', [
    { x: cx - 8, y: 10 },
    { x: cx + 8, y: 10 },
    { x: cx + 5, y: 4 },
    { x: cx - 5, y: 4 },
  ]);
  face(ctx, '#9b8b76', [
    { x: cx - 7, y: 10 },
    { x: cx + 7, y: 10 },
    { x: cx + 7, y: 20 },
    { x: cx - 7, y: 20 },
  ]);
  px(ctx, '#3a2210', cx - 4, 13, 4, 7);
  px(ctx, '#8a6a4c', cx + 3, 1, 4, 9);
  px(ctx, '#664c34', cx + 6, 1, 1, 9);
  px(ctx, '#c9beb2', cx + 2, -1, 2, 2);
  px(ctx, '#d9d0c6', cx + 5, -2, 2, 2);
}

export function iconSawmill(ctx: Ctx, cx: number): void {
  face(ctx, '#8f6a3c', [
    { x: cx - 10, y: 8 },
    { x: cx + 10, y: 8 },
    { x: cx + 6, y: 2 },
    { x: cx - 6, y: 2 },
  ]);
  px(ctx, '#5a3a1d', cx - 8, 8, 1, 10);
  px(ctx, '#5a3a1d', cx + 7, 8, 1, 10);
  px(ctx, '#8a5f34', cx - 8, 17, 16, 3);
  ctx.fillStyle = '#b9c0c6';
  ctx.beginPath();
  ctx.arc(cx + 1, 14, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a6167';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#6b4425';
  ctx.beginPath();
  ctx.arc(cx + 1, 14, 1.6, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, '#8a5f34', cx - 9, 19, 8, 2);
  px(ctx, '#d8b37c', cx - 1, 19, 2, 2);
}

export function iconWorkshop(ctx: Ctx, cx: number): void {
  face(ctx, '#8f5a3a', [
    { x: cx - 9, y: 9 },
    { x: cx + 9, y: 9 },
    { x: cx + 6, y: 3 },
    { x: cx - 6, y: 3 },
  ]);
  face(ctx, '#b08a58', [
    { x: cx - 8, y: 9 },
    { x: cx + 8, y: 9 },
    { x: cx + 8, y: 19 },
    { x: cx - 8, y: 19 },
  ]);
  px(ctx, '#4a2e17', cx - 8, 9, 16, 1);
  line(ctx, '#6b4425', { x: cx - 5, y: 18 }, { x: cx + 4, y: 11 }, 2);
  px(ctx, '#b9c0c6', cx + 2, 8, 7, 4);
  px(ctx, '#77828c', cx + 2, 11, 5, 1);
  px(ctx, '#6b4425', cx - 6, 14, 4, 2);
}

export function iconSilo(ctx: Ctx, cx: number): void {
  face(ctx, '#7c5a38', [
    { x: cx - 6, y: 7 },
    { x: cx + 6, y: 7 },
    { x: cx, y: 1 },
  ]);
  face(ctx, '#c9b481', [
    { x: cx - 5, y: 7 },
    { x: cx + 5, y: 7 },
    { x: cx + 5, y: 21 },
    { x: cx - 5, y: 21 },
  ]);
  px(ctx, '#a58f60', cx + 4, 7, 1, 14);
  for (const y of [10, 14, 18]) px(ctx, '#6f5a34', cx - 5, y, 10, 1);
  px(ctx, '#3a2210', cx - 2, 16, 4, 5);
  px(ctx, '#d7ac48', cx - 1, 1, 2, 2);
}

export function iconCellar(ctx: Ctx, cx: number): void {
  ctx.fillStyle = '#4f6b33';
  ctx.beginPath();
  ctx.ellipse(cx, 12, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  face(ctx, '#8f8471', [
    { x: cx - 7, y: 12 },
    { x: cx + 7, y: 12 },
    { x: cx + 7, y: 20 },
    { x: cx - 7, y: 20 },
  ]);
  px(ctx, '#5f7d3e', cx - 8, 10, 16, 2);
  px(ctx, '#3a2a1a', cx - 2, 13, 5, 7);
  px(ctx, '#d8b37c', cx + 1, 15, 1, 1);
  px(ctx, '#8a5f34', cx + 5, 15, 3, 5);
  px(ctx, '#b08048', cx + 5, 17, 3, 1);
}

export function iconPlaza(ctx: Ctx, cx: number): void {
  face(ctx, '#b3ac9e', [
    { x: cx, y: 5 },
    { x: cx + 11, y: 11 },
    { x: cx, y: 20 },
    { x: cx - 11, y: 11 },
  ]);
  line(ctx, '#7d776c', { x: cx - 6, y: 11 }, { x: cx + 6, y: 11 }, 0.8);
  line(ctx, '#7d776c', { x: cx - 3, y: 8 }, { x: cx + 3, y: 16 }, 0.8);
  ctx.fillStyle = '#8f897a';
  ctx.beginPath();
  ctx.ellipse(cx, 14, 5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7d96';
  ctx.beginPath();
  ctx.ellipse(cx, 14, 3, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, '#b3ac9e', cx - 1, 8, 2, 5);
  px(ctx, '#8fd0e2', cx - 1, 6, 2, 2);
}

export function iconChapel(ctx: Ctx, cx: number): void {
  face(ctx, '#6b5f8c', [
    { x: cx - 9, y: 11 },
    { x: cx + 9, y: 11 },
    { x: cx, y: 4 },
  ]);
  face(ctx, '#ddd2ba', [
    { x: cx - 7, y: 11 },
    { x: cx + 7, y: 11 },
    { x: cx + 7, y: 19 },
    { x: cx - 7, y: 19 },
  ]);
  px(ctx, '#4d6f9c', cx - 1, 12, 3, 4);
  face(ctx, '#e2d7c0', [
    { x: cx - 11, y: 20 },
    { x: cx - 5, y: 20 },
    { x: cx - 5, y: 4 },
    { x: cx - 11, y: 4 },
  ]);
  face(ctx, '#6b5f8c', [
    { x: cx - 12, y: 4 },
    { x: cx - 4, y: 4 },
    { x: cx - 8, y: 0 },
  ]);
  px(ctx, '#e6c96b', cx - 9, 0, 2, 5);
  px(ctx, '#e6c96b', cx - 11, 2, 6, 1);
  px(ctx, '#4a2e17', cx - 4, 15, 3, 5);
}

export function iconRoadBuilding(ctx: Ctx, cx: number): void {
  face(ctx, '#a98a5b', [
    { x: cx, y: 5 },
    { x: cx + 11, y: 11 },
    { x: cx, y: 19 },
    { x: cx - 11, y: 11 },
  ]);
  line(ctx, '#8a6d42', { x: cx - 9, y: 11 }, { x: cx + 9, y: 11 }, 0.8);
  const stones: [number, number][] = [
    [-5, 10],
    [1, 8],
    [5, 12],
    [-2, 13],
    [3, 15],
  ];
  for (const [dx, dy] of stones) {
    px(ctx, '#c2a474', cx + dx, dy, 3, 2);
    px(ctx, '#80653f', cx + dx, dy + 2, 3, 1);
  }
}

export function iconMarket(ctx: Ctx, cx: number): void {
  // Tenda bergaris.
  face(ctx, '#e9dcc0', [
    { x: cx - 10, y: 11 },
    { x: cx - 6, y: 4 },
    { x: cx + 6, y: 4 },
    { x: cx + 10, y: 11 },
  ]);
  for (let i = 0; i < 5; i += 2) {
    const x0 = cx - 10 + i * 4;
    face(
      ctx,
      '#b8392b',
      [
        { x: x0, y: 11 },
        { x: x0 + 4, y: 11 },
        { x: x0 + 3, y: 4 },
        { x: x0 + 1, y: 4 },
      ],
      false,
    );
  }
  px(ctx, '#4a2e17', cx - 9, 11, 2, 8);
  px(ctx, '#4a2e17', cx + 7, 11, 2, 8);
  px(ctx, '#a8773f', cx - 8, 15, 16, 4);
  px(ctx, '#c79a5a', cx - 8, 15, 16, 1);
  px(ctx, '#d6453d', cx - 5, 13, 3, 2);
  px(ctx, '#7cbb4a', cx + 1, 13, 3, 2);
}

export function iconWatchtower(ctx: Ctx, cx: number): void {
  face(ctx, '#7f766a', [
    { x: cx - 4, y: 21 },
    { x: cx + 4, y: 21 },
    { x: cx + 3, y: 12 },
    { x: cx - 3, y: 12 },
  ]);
  px(ctx, '#a37a48', cx - 5, 9, 10, 4);
  face(ctx, '#8a3a2a', [
    { x: cx - 6, y: 9 },
    { x: cx, y: 3 },
    { x: cx + 6, y: 9 },
  ]);
  px(ctx, '#1d1610', cx - 1, 10, 3, 2);
  px(ctx, '#d6453d', cx + 1, 1, 4, 2);
  px(ctx, '#2a1a0e', cx, 1, 1, 4);
}

export function createBuildingIcons(): Record<BuildingId, string> {
  const drawers: Record<BuildingId, (ctx: Ctx, cx: number) => void> = {
    house: iconHouse,
    cottage: iconCottage,
    longhouse: iconLonghouse,
    manor: iconManor,
    farm: iconFarm,
    orchard: iconOrchard,
    garden: iconGarden,
    mill: iconMill,
    bakery: iconBakery,
    kitchen: iconKitchen,
    smokehouse: iconSmokehouse,
    woodcutter: iconWoodcutter,
    sawmill: iconSawmill,
    workshop: iconWorkshop,
    storehouse: iconStorehouse,
    granary: iconGranary,
    silo: iconSilo,
    cellar: iconCellar,
    well: iconWell,
    plaza: iconPlaza,
    chapel: iconChapel,
    market: iconMarket,
    watchtower: iconWatchtower,
    road: iconRoadBuilding,
  };
  const out = {} as Record<BuildingId, string>;
  for (const id of Object.keys(drawers) as BuildingId[]) {
    const { canvas, ctx } = buildingIconCanvas();
    drawers[id](ctx, 12);
    out[id] = canvas.toDataURL();
  }
  return out;
}
