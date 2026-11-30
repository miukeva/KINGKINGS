import { C, circle, px, poly, rect, stroke } from '../palette';
import type { Ctx } from '../types';

/* ------------------------------------------------------------------ */
/* Ikon sumber daya                                                    */
/* ------------------------------------------------------------------ */

export function iconWood(ctx: Ctx): void {
  // Dua gelondong bersilang dengan lingkaran serat di ujungnya.
  stroke(
    ctx,
    C.out,
    [
      [4, 15],
      [15, 9],
    ],
    7,
  );
  stroke(
    ctx,
    C.wood,
    [
      [4, 15],
      [15, 9],
    ],
    4.5,
  );
  stroke(
    ctx,
    C.woodHi,
    [
      [4, 14],
      [14, 8],
    ],
    1.2,
  );
  circle(ctx, C.cream, 15, 9, 2.6);
  circle(ctx, C.creamDk, 15, 9, 1.2, false);
  px(ctx, C.woodDk, 14, 8, 2, 2);

  stroke(
    ctx,
    C.out,
    [
      [4, 6],
      [12, 13],
    ],
    6,
  );
  stroke(
    ctx,
    C.wood,
    [
      [4, 6],
      [12, 13],
    ],
    3.5,
  );
  circle(ctx, C.cream, 4, 6, 2.3);
  px(ctx, C.woodDk, 3, 5, 2, 2);
}

export function iconWheat(ctx: Ctx): void {
  stroke(
    ctx,
    C.greenDk,
    [
      [10, 18],
      [10, 9],
    ],
    1.5,
  );
  const grains: [number, number][] = [
    [10, 2],
    [7, 4],
    [13, 4],
    [7, 7],
    [13, 7],
    [8, 10],
    [12, 10],
    [10, 11],
  ];
  for (const [x, y] of grains) {
    px(ctx, C.goldDk, x - 2, y - 1, 4, 3);
    px(ctx, C.gold, x - 1, y - 1, 3, 2);
    px(ctx, C.goldHi, x - 1, y - 1, 1, 1);
  }
  stroke(
    ctx,
    C.greenDk,
    [
      [10, 13],
      [6, 11],
    ],
    1.2,
  );
  stroke(
    ctx,
    C.greenDk,
    [
      [10, 13],
      [14, 11],
    ],
    1.2,
  );
}

export function iconFlour(ctx: Ctx): void {
  poly(
    ctx,
    C.cream,
    [
      [8, 3],
      [13, 3],
      [15, 6],
      [16, 16],
      [5, 16],
      [6, 6],
    ],
    true,
  );
  poly(
    ctx,
    C.creamDk,
    [
      [5, 14],
      [16, 14],
      [16, 16],
      [5, 16],
    ],
    false,
  );
  rect(ctx, C.wood, 8, 2, 5, 2);
  stroke(
    ctx,
    C.woodDk,
    [
      [8, 3],
      [13, 3],
    ],
    1,
  );
  px(ctx, C.white, 8, 5, 2, 2);
  px(ctx, C.white, 12, 7, 1, 1);
  px(ctx, C.outSoft, 8, 8, 1, 1);
}

export function iconBread(ctx: Ctx): void {
  poly(
    ctx,
    C.gold,
    [
      [3, 12],
      [4, 7],
      [7, 5],
      [13, 5],
      [16, 7],
      [17, 12],
      [14, 15],
      [6, 15],
    ],
    true,
  );
  poly(
    ctx,
    C.goldHi,
    [
      [5, 10],
      [6, 7],
      [9, 6],
      [9, 10],
    ],
    false,
  );
  for (let i = 0; i < 3; i++)
    stroke(
      ctx,
      C.woodDk,
      [
        [7 + i * 3, 7],
        [8 + i * 3, 11],
      ],
      1.2,
    );
  px(ctx, C.goldDk, 5, 13, 10, 2);
}

export function iconFood(ctx: Ctx): void {
  // Mangkuk hangat dengan uap.
  poly(
    ctx,
    C.creamDk,
    [
      [3, 10],
      [17, 10],
      [14, 17],
      [6, 17],
    ],
    true,
  );
  rect(ctx, C.cream, 5, 10, 10, 2);
  px(ctx, C.gold, 8, 11, 4, 2);
  for (let i = 0; i < 2; i++) {
    stroke(
      ctx,
      C.creamDk,
      [
        [7 + i * 5, 8],
        [8 + i * 5, 5],
        [7 + i * 5, 3],
      ],
      1.3,
    );
  }
}

export function iconStorage(ctx: Ctx): void {
  // Tong kayu dengan dua simpai besi.
  poly(
    ctx,
    C.wood,
    [
      [5, 3],
      [15, 3],
      [17, 6],
      [17, 14],
      [15, 17],
      [5, 17],
      [3, 14],
      [3, 6],
    ],
    true,
  );
  poly(
    ctx,
    C.woodHi,
    [
      [5, 4],
      [8, 4],
      [6, 16],
      [5, 15],
    ],
    false,
  );
  px(ctx, C.steelDk, 3, 6, 14, 2);
  px(ctx, C.steel, 3, 6, 14, 1);
  px(ctx, C.steelDk, 3, 13, 14, 2);
  px(ctx, C.steel, 3, 13, 14, 1);
  px(ctx, C.outSoft, 9, 9, 2, 4);
}

export function iconWater(ctx: Ctx): void {
  poly(
    ctx,
    C.blue,
    [
      [10, 2],
      [16, 10],
      [14, 16],
      [6, 16],
      [4, 10],
    ],
    true,
  );
  poly(
    ctx,
    C.blueHi,
    [
      [8, 9],
      [10, 5],
      [10, 11],
      [7, 12],
    ],
    false,
  );
  px(ctx, C.white, 8, 10, 2, 2);
}
