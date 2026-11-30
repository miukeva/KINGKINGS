import { C, circle, px, poly, rect, ring, stroke } from '../palette';
import type { Ctx } from '../types';

/* ------------------------------------------------------------------ */
/* Ikon tempat, bangunan, dan kategori                                 */
/* ------------------------------------------------------------------ */

export function iconHousing(ctx: Ctx): void {
  poly(
    ctx,
    C.red,
    [
      [2, 9],
      [10, 2],
      [18, 9],
    ],
    true,
  );
  rect(ctx, C.cream, 4, 9, 12, 8);
  rect(ctx, C.woodHi, 4, 9, 12, 1);
  rect(ctx, C.woodDk, 8, 12, 4, 5);
  px(ctx, C.gold, 8, 14, 1, 1);
  rect(ctx, C.woodDk, 5, 11, 2, 2);
  rect(ctx, C.woodDk, 13, 11, 2, 2);
}

export function iconIndustry(ctx: Ctx): void {
  stroke(
    ctx,
    C.out,
    [
      [10, 4],
      [14, 15],
    ],
    5,
  );
  stroke(
    ctx,
    C.wood,
    [
      [10, 4],
      [14, 15],
    ],
    2.4,
  );
  poly(
    ctx,
    C.steel,
    [
      [4, 3],
      [10, 2],
      [12, 7],
      [7, 8],
    ],
    true,
  );
  px(ctx, C.steelDk, 5, 4, 5, 1);
  rect(ctx, C.woodDk, 3, 15, 14, 3);
  rect(ctx, C.wood, 4, 15, 12, 1);
}

export function iconCivic(ctx: Ctx): void {
  // Sumur desa beratap.
  poly(
    ctx,
    C.red,
    [
      [3, 6],
      [10, 2],
      [17, 6],
    ],
    true,
  );
  stroke(
    ctx,
    C.woodDk,
    [
      [4, 6],
      [4, 13],
    ],
    1.4,
  );
  stroke(
    ctx,
    C.woodDk,
    [
      [16, 6],
      [16, 13],
    ],
    1.4,
  );
  poly(
    ctx,
    C.steel,
    [
      [3, 12],
      [17, 12],
      [17, 16],
      [14, 18],
      [6, 18],
      [3, 16],
    ],
    true,
  );
  poly(
    ctx,
    C.blue,
    [
      [5, 13],
      [15, 13],
      [14, 16],
      [6, 16],
    ],
    false,
  );
  px(ctx, C.blueHi, 8, 14, 3, 1);
}

export function iconRoad(ctx: Ctx): void {
  poly(
    ctx,
    C.creamDk,
    [
      [2, 14],
      [8, 6],
      [18, 10],
      [12, 18],
    ],
    true,
  );
  poly(
    ctx,
    C.cream,
    [
      [4, 14],
      [9, 8],
      [15, 10],
      [11, 16],
    ],
    false,
  );
  for (const [x, y] of [
    [7, 12],
    [10, 10],
    [9, 14],
    [12, 13],
    [13, 9],
  ] as [number, number][]) {
    px(ctx, C.creamDk, x, y, 2, 1);
  }
  px(ctx, C.green, 3, 16, 2, 1);
  px(ctx, C.green, 15, 8, 2, 1);
}

export function iconMillstone(ctx: Ctx): void {
  circle(ctx, C.steelDk, 10, 10, 7);
  circle(ctx, C.steel, 10, 10, 5.5, false);
  circle(ctx, C.out, 10, 10, 1.6, false);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    stroke(
      ctx,
      C.steelDk,
      [
        [10 + Math.cos(a) * 2.5, 10 + Math.sin(a) * 2.5],
        [10 + Math.cos(a) * 5, 10 + Math.sin(a) * 5],
      ],
      0.9,
    );
  }
}

export function iconCrown(ctx: Ctx): void {
  poly(
    ctx,
    C.gold,
    [
      [3, 15],
      [4, 6],
      [8, 10],
      [10, 4],
      [12, 10],
      [16, 6],
      [17, 15],
    ],
    true,
  );
  rect(ctx, C.goldDk, 3, 14, 14, 3);
  px(ctx, C.goldHi, 4, 7, 1, 1);
  px(ctx, C.goldHi, 10, 5, 1, 2);
  px(ctx, C.goldHi, 16, 7, 1, 1);
  px(ctx, C.red, 9, 12, 2, 2);
}

/** Cincin penanda lokasi untuk ikon "pusat desa". */
export function iconCenter(ctx: Ctx): void {
  ring(ctx, C.gold, 10, 10, 7, 4);
  circle(ctx, C.gold, 10, 10, 2);
  px(ctx, C.goldHi, 9, 9, 1, 1);
  stroke(
    ctx,
    C.cream,
    [
      [10, 1],
      [10, 4],
    ],
    1.4,
  );
  stroke(
    ctx,
    C.cream,
    [
      [10, 16],
      [10, 19],
    ],
    1.4,
  );
  stroke(
    ctx,
    C.cream,
    [
      [1, 10],
      [4, 10],
    ],
    1.4,
  );
  stroke(
    ctx,
    C.cream,
    [
      [16, 10],
      [19, 10],
    ],
    1.4,
  );
}
