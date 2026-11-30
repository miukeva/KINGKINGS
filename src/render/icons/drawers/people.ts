import { C, circle, heart, px, poly, rect, stroke } from '../palette';
import type { Ctx } from '../types';

/* ------------------------------------------------------------------ */
/* Ikon warga, status, dan kebutuhan                                  */
/* ------------------------------------------------------------------ */

export function iconPopulation(ctx: Ctx): void {
  // Tiga siluet warga: dua di belakang, satu di depan.
  circle(ctx, C.creamDk, 7, 6, 2.2);
  poly(
    ctx,
    C.creamDk,
    [
      [3, 15],
      [4, 11],
      [7, 10],
      [10, 11],
      [11, 15],
    ],
    true,
  );
  circle(ctx, C.gold, 13, 7, 2.2);
  poly(
    ctx,
    C.gold,
    [
      [9, 16],
      [10, 12],
      [13, 11],
      [16, 12],
      [17, 16],
    ],
    true,
  );
  circle(ctx, C.cream, 10, 10, 2.4);
  poly(
    ctx,
    C.cream,
    [
      [5, 19],
      [6, 14],
      [10, 13],
      [14, 14],
      [15, 19],
    ],
    true,
  );
}

export function iconSatisfaction(ctx: Ctx): void {
  poly(
    ctx,
    C.goldDk,
    [
      [10, 2],
      [17, 5],
      [16, 13],
      [10, 18],
      [4, 13],
      [3, 5],
    ],
    true,
  );
  poly(
    ctx,
    C.gold,
    [
      [10, 4],
      [15, 6],
      [14, 12],
      [10, 16],
      [6, 12],
      [5, 6],
    ],
    false,
  );
  heart(ctx, C.cream, 10, 10, 3.2);
}

export function iconHealth(ctx: Ctx): void {
  heart(ctx, C.red, 10, 9, 6);
  px(ctx, C.cream, 9, 6, 2, 6);
  px(ctx, C.cream, 7, 8, 6, 2);
}

export function iconLoyalty(ctx: Ctx): void {
  stroke(
    ctx,
    C.woodDk,
    [
      [4, 2],
      [4, 18],
    ],
    2,
  );
  poly(
    ctx,
    C.gold,
    [
      [5, 3],
      [16, 5],
      [13, 9],
      [16, 12],
      [5, 12],
    ],
    true,
  );
  poly(
    ctx,
    C.goldHi,
    [
      [6, 4],
      [10, 5],
      [9, 7],
      [6, 7],
    ],
    false,
  );
  px(ctx, C.red, 9, 7, 3, 3);
}

export function iconEnergy(ctx: Ctx): void {
  poly(
    ctx,
    C.gold,
    [
      [11, 2],
      [5, 11],
      [9, 11],
      [7, 18],
      [15, 8],
      [10, 8],
      [13, 2],
    ],
    true,
  );
  px(ctx, C.goldHi, 9, 5, 2, 2);
}

export function iconBed(ctx: Ctx): void {
  rect(ctx, C.woodDk, 2, 8, 16, 7);
  rect(ctx, C.cream, 3, 9, 14, 3);
  rect(ctx, C.blue, 3, 6, 5, 4);
  rect(ctx, C.creamDk, 9, 9, 8, 3);
  px(ctx, C.woodHi, 2, 13, 2, 3);
  px(ctx, C.woodHi, 16, 13, 2, 3);
}

export function iconWorker(ctx: Ctx): void {
  circle(ctx, C.cream, 10, 7, 3.2);
  rect(ctx, C.gold, 5, 2, 10, 2);
  px(ctx, C.goldDk, 6, 1, 8, 1);
  poly(
    ctx,
    C.green,
    [
      [5, 17],
      [6, 11],
      [10, 10],
      [14, 11],
      [15, 17],
    ],
    true,
  );
  px(ctx, C.gold, 8, 13, 4, 1);
}

export function iconSleep(ctx: Ctx): void {
  circle(ctx, C.creamDk, 8, 11, 5.5);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(11, 8.5, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  px(ctx, C.gold, 13, 4, 4, 1);
  px(ctx, C.gold, 15, 5, 1, 1);
  px(ctx, C.gold, 13, 6, 2, 1);
}

export function iconWalk(ctx: Ctx): void {
  // Jejak langkah.
  poly(
    ctx,
    C.wood,
    [
      [5, 12],
      [8, 10],
      [11, 11],
      [12, 16],
      [7, 17],
    ],
    true,
  );
  px(ctx, C.woodHi, 7, 11, 3, 1);
  poly(
    ctx,
    C.wood,
    [
      [12, 5],
      [15, 4],
      [17, 6],
      [16, 10],
      [13, 10],
    ],
    true,
  );
  px(ctx, C.creamDk, 14, 5, 2, 1);
}

export function iconIdle(ctx: Ctx): void {
  circle(ctx, C.creamDk, 5, 12, 1.4);
  circle(ctx, C.creamDk, 10, 12, 1.4);
  circle(ctx, C.creamDk, 15, 12, 1.4);
}

/** Ikon gender memakai simbol Mars/Venus yang digambar terpisah. */
export function drawMale(ctx: Ctx): void {
  circle(ctx, C.blue, 8, 11, 4.4);
  stroke(
    ctx,
    C.blue,
    [
      [11, 8],
      [16, 3],
    ],
    2.2,
  );
  poly(
    ctx,
    C.blueHi,
    [
      [13, 3],
      [17, 2],
      [16, 6],
    ],
    true,
  );
}

export function drawFemale(ctx: Ctx): void {
  circle(ctx, C.pink, 10, 12, 4.4);
  stroke(
    ctx,
    C.pink,
    [
      [10, 7],
      [10, 2],
    ],
    2.2,
  );
  poly(
    ctx,
    C.pinkHi,
    [
      [7, 5],
      [10, 1],
      [13, 5],
    ],
    true,
  );
  stroke(
    ctx,
    C.pink,
    [
      [7, 16],
      [10, 13],
      [13, 16],
    ],
    1.6,
  );
}
