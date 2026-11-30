import { C, circle, px, poly, rect, stroke } from '../palette';
import type { Ctx } from '../types';

/* ------------------------------------------------------------------ */
/* Ikon kerajaan, siklus waktu, dan umpan balik                        */
/* ------------------------------------------------------------------ */

export function iconSun(ctx: Ctx): void {
  circle(ctx, C.gold, 10, 10, 4.5);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    stroke(
      ctx,
      C.gold,
      [
        [10 + Math.cos(a) * 6, 10 + Math.sin(a) * 6],
        [10 + Math.cos(a) * 8, 10 + Math.sin(a) * 8],
      ],
      1.6,
    );
  }
  px(ctx, C.goldHi, 8, 8, 2, 1);
}

export function iconMoon(ctx: Ctx): void {
  circle(ctx, C.creamDk, 10, 10, 7);
  circle(ctx, '#00000000', 13, 7, 6, false);
  // Potong bulan sabit dengan latar transparan.
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(13, 7, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  px(ctx, C.cream, 5, 8, 2, 2);
}

export function iconEconomy(ctx: Ctx): void {
  for (let i = 0; i < 3; i++) {
    circle(ctx, C.gold, 8 + i * 2, 13 - i * 3, 4);
  }
  px(ctx, C.goldHi, 7, 10, 2, 2);
  px(ctx, C.woodDk, 9, 5, 3, 1);
}

export function iconDeath(ctx: Ctx): void {
  rect(ctx, C.steelDk, 8, 3, 4, 13);
  rect(ctx, C.steel, 4, 6, 12, 3);
  rect(ctx, C.woodDk, 5, 16, 10, 2);
  px(ctx, C.greenDk, 7, 18, 2, 1);
  px(ctx, C.greenDk, 12, 17, 2, 1);
}

export function iconGeneral(ctx: Ctx): void {
  // Bulu pena.
  stroke(
    ctx,
    C.cream,
    [
      [15, 3],
      [6, 15],
    ],
    3,
  );
  stroke(
    ctx,
    C.creamDk,
    [
      [15, 3],
      [6, 15],
    ],
    1,
  );
  px(ctx, C.gold, 5, 14, 2, 2);
  px(ctx, C.woodDk, 3, 17, 4, 2);
  poly(
    ctx,
    C.cream,
    [
      [15, 2],
      [18, 5],
      [15, 5],
    ],
    true,
  );
}

export function iconInfo(ctx: Ctx): void {
  circle(ctx, C.blue, 10, 10, 7.5);
  px(ctx, C.cream, 9, 6, 2, 2);
  px(ctx, C.cream, 9, 9, 2, 6);
}

export function iconGood(ctx: Ctx): void {
  circle(ctx, C.green, 10, 10, 7.5);
  stroke(
    ctx,
    C.cream,
    [
      [6, 10],
      [9, 13],
      [14, 7],
    ],
    2.2,
  );
}

export function iconWarn(ctx: Ctx): void {
  poly(
    ctx,
    C.gold,
    [
      [10, 2],
      [18, 17],
      [2, 17],
    ],
    true,
  );
  px(ctx, C.out, 9, 7, 2, 5);
  px(ctx, C.out, 9, 14, 2, 2);
}

export function iconBad(ctx: Ctx): void {
  circle(ctx, C.red, 10, 10, 7.5);
  stroke(
    ctx,
    C.cream,
    [
      [6, 6],
      [14, 14],
    ],
    2.2,
  );
  stroke(
    ctx,
    C.cream,
    [
      [14, 6],
      [6, 14],
    ],
    2.2,
  );
}
