import { C, circle, px, poly, rect, stroke } from '../palette';
import type { Ctx } from '../types';

/* ------------------------------------------------------------------ */
/* Ikon kendali antarmuka                                               */
/* ------------------------------------------------------------------ */

export function iconTime(ctx: Ctx): void {
  // Jam pasir kuningan.
  rect(ctx, C.wood, 5, 2, 10, 2);
  rect(ctx, C.wood, 5, 16, 10, 2);
  poly(
    ctx,
    C.creamDk,
    [
      [6, 4],
      [14, 4],
      [11, 10],
      [14, 16],
      [6, 16],
      [9, 10],
    ],
    true,
  );
  poly(
    ctx,
    C.gold,
    [
      [8, 5],
      [12, 5],
      [10, 9],
    ],
    false,
  );
  poly(
    ctx,
    C.gold,
    [
      [7, 15],
      [13, 15],
      [10, 11],
    ],
    false,
  );
  px(ctx, C.goldHi, 9, 6, 1, 1);
}

export function iconPause(ctx: Ctx): void {
  rect(ctx, C.gold, 5, 4, 4, 12);
  rect(ctx, C.gold, 11, 4, 4, 12);
  px(ctx, C.goldHi, 5, 4, 1, 12);
  px(ctx, C.goldHi, 11, 4, 1, 12);
}

export function iconPlay(ctx: Ctx): void {
  poly(
    ctx,
    C.gold,
    [
      [6, 3],
      [17, 10],
      [6, 17],
    ],
    true,
  );
  px(ctx, C.goldHi, 7, 5, 2, 10);
}

export function iconSpeed(ctx: Ctx): void {
  for (let i = 0; i < 3; i++) {
    poly(
      ctx,
      i === 2 ? C.goldHi : C.gold,
      [
        [5 + i * 4, 5],
        [9 + i * 4, 10],
        [5 + i * 4, 15],
      ],
      true,
    );
  }
}

export function iconChronicle(ctx: Ctx): void {
  // Buku terbuka dengan pita emas.
  poly(
    ctx,
    C.creamDk,
    [
      [2, 5],
      [9, 3],
      [9, 16],
      [2, 17],
    ],
    true,
  );
  poly(
    ctx,
    C.cream,
    [
      [10, 3],
      [18, 5],
      [18, 17],
      [10, 16],
    ],
    true,
  );
  poly(
    ctx,
    C.cream,
    [
      [3, 6],
      [8, 4],
      [8, 14],
      [3, 15],
    ],
    false,
  );
  poly(
    ctx,
    C.cream,
    [
      [11, 4],
      [17, 6],
      [17, 15],
      [11, 14],
    ],
    false,
  );
  for (let i = 0; i < 4; i++) {
    stroke(
      ctx,
      C.creamDk,
      [
        [4, 7 + i * 2],
        [7, 6 + i * 2],
      ],
      0.8,
    );
    stroke(
      ctx,
      C.creamDk,
      [
        [12, 6 + i * 2],
        [16, 7 + i * 2],
      ],
      0.8,
    );
  }
  px(ctx, C.red, 13, 2, 3, 5);
}

export function iconSave(ctx: Ctx): void {
  // Gulungan kulit dengan segel lilin merah.
  rect(ctx, C.cream, 5, 4, 10, 13);
  rect(ctx, C.creamDk, 4, 3, 12, 2);
  rect(ctx, C.creamDk, 4, 16, 12, 2);
  px(ctx, C.woodDk, 7, 7, 6, 1);
  px(ctx, C.woodDk, 7, 10, 6, 1);
  px(ctx, C.woodDk, 7, 13, 4, 1);
  circle(ctx, C.red, 15, 15, 2.4);
  px(ctx, C.redHi, 14, 14, 2, 1);
}

export function iconLoad(ctx: Ctx): void {
  rect(ctx, C.cream, 4, 3, 12, 14);
  rect(ctx, C.creamDk, 4, 3, 12, 2);
  stroke(
    ctx,
    C.goldDk,
    [
      [10, 6],
      [10, 12],
    ],
    2,
  );
  poly(
    ctx,
    C.gold,
    [
      [7, 10],
      [10, 14],
      [13, 10],
    ],
    true,
  );
}

export function iconTrash(ctx: Ctx): void {
  rect(ctx, C.woodDk, 6, 6, 8, 12);
  rect(ctx, C.wood, 7, 7, 2, 10);
  rect(ctx, C.wood, 11, 7, 2, 10);
  rect(ctx, C.woodDk, 4, 4, 12, 2);
  rect(ctx, C.woodDk, 8, 2, 4, 2);
  px(ctx, C.steelDk, 6, 8, 1, 1);
}

export function iconExport(ctx: Ctx): void {
  rect(ctx, C.wood, 3, 10, 14, 7);
  rect(ctx, C.woodHi, 4, 11, 12, 2);
  stroke(
    ctx,
    C.goldDk,
    [
      [10, 12],
      [10, 3],
    ],
    2,
  );
  poly(
    ctx,
    C.gold,
    [
      [6, 6],
      [10, 2],
      [14, 6],
    ],
    true,
  );
}

export function iconImport(ctx: Ctx): void {
  rect(ctx, C.wood, 3, 10, 14, 7);
  rect(ctx, C.woodHi, 4, 11, 12, 2);
  stroke(
    ctx,
    C.goldDk,
    [
      [10, 2],
      [10, 11],
    ],
    2,
  );
  poly(
    ctx,
    C.gold,
    [
      [6, 8],
      [10, 12],
      [14, 8],
    ],
    true,
  );
}

export function iconHelp(ctx: Ctx): void {
  poly(
    ctx,
    C.blueDk,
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
    C.blue,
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
  // Tanda tanya blok.
  px(ctx, C.cream, 8, 6, 4, 2);
  px(ctx, C.cream, 11, 7, 2, 3);
  px(ctx, C.cream, 9, 9, 3, 2);
  px(ctx, C.cream, 9, 12, 2, 2);
}

export function iconMap(ctx: Ctx): void {
  poly(
    ctx,
    C.creamDk,
    [
      [2, 4],
      [8, 2],
      [8, 17],
      [2, 18],
    ],
    true,
  );
  poly(
    ctx,
    C.cream,
    [
      [9, 2],
      [15, 4],
      [15, 18],
      [9, 17],
    ],
    true,
  );
  poly(
    ctx,
    C.cream,
    [
      [16, 4],
      [18, 5],
      [18, 18],
      [16, 17],
    ],
    true,
  );
  stroke(
    ctx,
    C.red,
    [
      [5, 12],
      [10, 9],
      [13, 11],
    ],
    1.4,
  );
  px(ctx, C.red, 12, 9, 3, 3);
  stroke(
    ctx,
    C.greenDk,
    [
      [3, 7],
      [6, 6],
    ],
    1,
  );
}

export function iconBuild(ctx: Ctx): void {
  // Palu dan sekop bersilang.
  stroke(
    ctx,
    C.out,
    [
      [5, 16],
      [14, 6],
    ],
    5,
  );
  stroke(
    ctx,
    C.wood,
    [
      [5, 16],
      [14, 6],
    ],
    2.5,
  );
  rect(ctx, C.steel, 11, 2, 6, 4);
  px(ctx, C.steelDk, 12, 3, 4, 1);
  stroke(
    ctx,
    C.out,
    [
      [15, 16],
      [6, 7],
    ],
    4,
  );
  stroke(
    ctx,
    C.wood,
    [
      [15, 16],
      [6, 7],
    ],
    1.6,
  );
  poly(
    ctx,
    C.steelDk,
    [
      [3, 5],
      [8, 3],
      [10, 6],
      [5, 8],
    ],
    true,
  );
  px(ctx, C.steel, 4, 4, 3, 1);
}

export function iconMoney(ctx: Ctx): void {
  // Koin emas dengan cincin dan kilau.
  circle(ctx, C.goldDk, 10, 10, 8);
  circle(ctx, C.gold, 10, 10, 6.4, false);
  circle(ctx, C.goldDk, 10, 10, 4.3, false);
  circle(ctx, C.goldHi, 10, 10, 3.6, false);
  px(ctx, C.white, 7, 6, 2, 1);
}

export function iconSettings(ctx: Ctx): void {
  // Roda gigi: cincin tebal dengan delapan gigi.
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const cx = 10 + Math.cos(angle) * 6.6;
    const cy = 10 + Math.sin(angle) * 6.6;
    circle(ctx, C.steelDk, cx, cy, 1.9, false);
  }
  circle(ctx, C.steelDk, 10, 10, 7);
  circle(ctx, C.steel, 10, 10, 5.2, false);
  circle(ctx, C.out, 10, 10, 2.4, false);
  px(ctx, C.steel, 9, 5, 2, 1);
}

export function iconMove(ctx: Ctx): void {
  // Empat panah arah untuk memindahkan objek.
  stroke(
    ctx,
    C.out,
    [
      [10, 3],
      [10, 17],
    ],
    3.2,
  );
  stroke(
    ctx,
    C.out,
    [
      [3, 10],
      [17, 10],
    ],
    3.2,
  );
  stroke(
    ctx,
    C.gold,
    [
      [10, 3.5],
      [10, 16.5],
    ],
    1.6,
  );
  stroke(
    ctx,
    C.gold,
    [
      [3.5, 10],
      [16.5, 10],
    ],
    1.6,
  );
  poly(
    ctx,
    C.gold,
    [
      [10, 1.5],
      [13, 5],
      [7, 5],
    ],
    true,
  );
  poly(
    ctx,
    C.gold,
    [
      [10, 18.5],
      [13, 15],
      [7, 15],
    ],
    true,
  );
  poly(
    ctx,
    C.gold,
    [
      [1.5, 10],
      [5, 7],
      [5, 13],
    ],
    true,
  );
  poly(
    ctx,
    C.gold,
    [
      [18.5, 10],
      [15, 7],
      [15, 13],
    ],
    true,
  );
}

/** Kaca pembesar; `sign` menentukan arah simbol plus/minus. */
export function iconZoom(ctx: Ctx, sign: 1 | -1): void {
  circle(ctx, C.blue, 9, 9, 5.5);
  circle(ctx, C.blueHi, 9, 9, 4, false);
  stroke(
    ctx,
    C.wood,
    [
      [13, 13],
      [18, 18],
    ],
    3,
  );
  px(ctx, C.cream, 7, 8, 4, 1.4);
  if (sign === 1) px(ctx, C.cream, 8.4, 6.5, 1.4, 4);
}

export function iconClose(ctx: Ctx): void {
  stroke(
    ctx,
    C.cream,
    [
      [5, 5],
      [15, 15],
    ],
    2.4,
  );
  stroke(
    ctx,
    C.cream,
    [
      [15, 5],
      [5, 15],
    ],
    2.4,
  );
  stroke(
    ctx,
    C.out,
    [
      [4, 4],
      [16, 16],
    ],
    0.8,
  );
}

export function iconSearch(ctx: Ctx): void {
  circle(ctx, C.creamDk, 8, 8, 5);
  circle(ctx, C.cream, 8, 8, 3.6, false);
  stroke(
    ctx,
    C.wood,
    [
      [12, 12],
      [18, 18],
    ],
    3,
  );
  px(ctx, C.woodHi, 13, 13, 1, 1);
}

export function iconFilterAll(ctx: Ctx): void {
  for (let i = 0; i < 3; i++) {
    rect(ctx, i === 0 ? C.gold : C.creamDk, 4, 4 + i * 5, 12 - i * 3, 2);
  }
}

export function iconFilterWork(ctx: Ctx): void {
  stroke(
    ctx,
    C.wood,
    [
      [5, 16],
      [13, 7],
    ],
    3,
  );
  rect(ctx, C.steel, 11, 3, 6, 4);
  px(ctx, C.cream, 12, 4, 2, 1);
}

export function iconFilterIdle(ctx: Ctx): void {
  rect(ctx, C.wood, 6, 3, 8, 2);
  rect(ctx, C.wood, 6, 15, 8, 2);
  poly(
    ctx,
    C.creamDk,
    [
      [7, 5],
      [13, 5],
      [10, 10],
      [13, 15],
      [7, 15],
      [10, 10],
    ],
    true,
  );
  px(ctx, C.gold, 9, 11, 2, 3);
}

export function iconFilterHungry(ctx: Ctx): void {
  poly(
    ctx,
    C.gold,
    [
      [3, 11],
      [5, 6],
      [8, 5],
      [13, 5],
      [16, 7],
      [17, 12],
      [14, 15],
      [6, 15],
    ],
    true,
  );
  for (let i = 0; i < 2; i++)
    stroke(
      ctx,
      C.woodDk,
      [
        [8 + i * 4, 7],
        [9 + i * 4, 11],
      ],
      1.2,
    );
  px(ctx, C.red, 15, 13, 4, 4);
  px(ctx, C.cream, 16, 14, 1, 2);
}
