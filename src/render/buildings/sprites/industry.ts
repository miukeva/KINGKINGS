import {
  groundDetails,
  hipRoof,
  isoBox,
  leftDoor,
  leftWindow,
  line,
  makeCanvas,
  plankWalls,
  point,
  px,
  rightWindow,
  shadow,
  timberFrame,
} from '../primitives';
import type { BuildingSprite } from '../types';

export function drawWoodcutter(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(58, 58);
  const cx = 29;
  const baseY = 49;
  const hw = 0.78;
  const hh = 0.62;

  shadow(ctx, cx, baseY, 23);
  groundDetails(ctx, cx, baseY, 24);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.03,
    hh: hh + 0.02,
    height: 4,
    left: '#7b7161',
    right: '#5b5346',
    top: '#918573',
  });
  isoBox(ctx, {
    cx,
    baseY: baseY - 4,
    hw,
    hh,
    height: 16,
    left: '#a87d4c',
    right: '#805c33',
  });
  plankWalls(ctx, cx, baseY - 4, hw, hh, 16, '#a87d4c', '#805c33', 5);

  // Ujung gelondong di sudut-sudut kabin.
  const corners: [number, number][] = [
    [-hw, hh],
    [hw, hh],
    [hw, -hh],
  ];
  for (const [u, v] of corners) {
    for (let i = 0; i < 4; i++) {
      const p = point(cx, baseY - 4, u, v, 2 + i * 4);
      px(ctx, '#4a2f18', p.x - 2, p.y - 1, 5, 3);
      px(ctx, '#d0a76f', p.x - 1, p.y, 3, 2);
      px(ctx, '#8a6337', p.x, p.y, 1, 1);
    }
  }

  leftDoor(ctx, cx, baseY - 4, hh, -0.38, 0.02, 10, '#38220f', '#63401f');
  leftWindow(ctx, cx, baseY - 4, hh, 0.26, 0.54, 8, 6);
  rightWindow(ctx, cx, baseY - 4, hw, -0.24, 0.2, 8, 6, false);

  hipRoof(ctx, cx, baseY - 4, hw, hh, 16, 0.19, 12, {
    base: '#6e5133',
    dark: '#44301c',
    light: '#8d6b45',
    ridge: '#a98658',
  });

  // Tumpukan kayu dan tunggul dengan kapak.
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 3; i++) {
      const x = cx + 17 + i * 5;
      const y = baseY - 3 - row * 4;
      px(ctx, '#3c2512', x - 1, y - 3, 6, 5);
      px(ctx, '#8a5c30', x, y - 3, 5, 4);
      px(ctx, '#d8b37c', x + 4, y - 3, 2, 4);
      px(ctx, '#a67c4b', x + 4, y - 2, 1, 2);
    }
  }
  px(ctx, '#4a3018', cx - 24, baseY - 4, 7, 4);
  px(ctx, '#c39b65', cx - 24, baseY - 5, 7, 2);
  px(ctx, '#8a6337', cx - 22, baseY - 5, 3, 1);
  line(ctx, '#6b4524', { x: cx - 21, y: baseY - 5 }, { x: cx - 17, y: baseY - 14 }, 1.4);
  px(ctx, '#c4cdd5', cx - 19, baseY - 16, 5, 3);
  px(ctx, '#77828c', cx - 19, baseY - 14, 5, 1);

  const smoke = point(cx, baseY - 4, 0.2, -0.2, 20);
  return { canvas, meta: { smoke: { x: smoke.x, y: smoke.y } } };
}

export function drawSawmill(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(74, 60);
  const cx = 37;
  const baseY = 52;
  const hw = 0.94;
  const hh = 0.62;

  shadow(ctx, cx, baseY, 28);
  groundDetails(ctx, cx, baseY, 30);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.04,
    hh: hh + 0.03,
    height: 4,
    left: '#7b7162',
    right: '#5c5448',
    top: '#918675',
  });

  // Lantai kerja terbuka dengan tiang penopang.
  const floorY = baseY - 4;
  for (const [u, v] of [
    [-hw, hh],
    [hw, hh],
    [hw, -hh],
    [-hw, -hh],
  ]) {
    const p = point(cx, floorY, u, v);
    line(ctx, '#4a2e17', p, { x: p.x, y: p.y - 16 }, 3);
    line(ctx, '#8a5f34', { x: p.x + 1, y: p.y }, { x: p.x + 1, y: p.y - 15 }, 1);
  }

  // Meja gergaji dan bilah bundar.
  isoBox(ctx, {
    cx: cx - 6,
    baseY: floorY - 2,
    hw: 0.42,
    hh: 0.34,
    height: 7,
    left: '#8a5f34',
    right: '#66431f',
    top: '#a67a48',
  });
  const blade = point(cx - 6, floorY - 2, 0.05, 0.3, 13);
  ctx.fillStyle = '#b9c0c6';
  ctx.beginPath();
  ctx.arc(blade.x, blade.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a6167';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#6b4425';
  ctx.beginPath();
  ctx.arc(blade.x, blade.y, 2, 0, Math.PI * 2);
  ctx.fill();

  // Tumpukan gelondong kayu.
  for (let i = 0; i < 4; i++) {
    const p = point(cx, floorY, 0.55 + i * 0.07, hh - 0.05, i < 2 ? 3 : 9);
    px(ctx, '#4a2e17', p.x - 6, p.y - 3, 13, 6);
    px(ctx, '#8a5f34', p.x - 5, p.y - 2, 11, 3);
    px(ctx, '#d8b37c', p.x + 5, p.y - 2, 2, 3);
  }

  hipRoof(ctx, cx, floorY, hw, hh, 16, 0.2, 10, {
    base: '#8f6a3c',
    dark: '#64471f',
    light: '#b18a54',
    ridge: '#c9a874',
  });
  return { canvas, meta: {} };
}

export function drawWorkshop(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(66, 60);
  const cx = 33;
  const baseY = 52;
  const hw = 0.82;
  const hh = 0.6;

  shadow(ctx, cx, baseY, 24);
  groundDetails(ctx, cx, baseY, 33);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.04,
    hh: hh + 0.03,
    height: 4,
    left: '#7b7162',
    right: '#5c5448',
    top: '#918675',
  });
  isoBox(ctx, {
    cx,
    baseY: baseY - 4,
    hw,
    hh,
    height: 17,
    left: '#b08a58',
    right: '#8a6638',
  });
  plankWalls(ctx, cx, baseY - 4, hw, hh, 17, '#b08a58', '#8a6638', 5);
  timberFrame(ctx, cx, baseY - 4, hw, hh, 17, '#a67e4c', '#7f5c30');

  leftDoor(ctx, cx, baseY - 4, hh, -0.46, -0.1, 11, '#3a2210', '#5c3a1c');
  rightWindow(ctx, cx, baseY - 4, hw, -0.34, 0.06, 7, 6);

  hipRoof(ctx, cx, baseY - 4, hw, hh, 17, 0.17, 12, {
    base: '#8f5a3a',
    dark: '#633a22',
    light: '#b37a52',
    ridge: '#cc9a6e',
  });

  // Meja kerja di luar dengan gergaji dan palu.
  const bench = point(cx, baseY, 0.9, 0.5, 0);
  px(ctx, '#4a2e17', bench.x - 5, bench.y - 8, 12, 2);
  px(ctx, '#6b4425', bench.x - 5, bench.y - 6, 2, 6);
  px(ctx, '#6b4425', bench.x + 5, bench.y - 6, 2, 6);
  px(ctx, '#b9c0c6', bench.x - 1, bench.y - 11, 6, 2);
  px(ctx, '#8a5f34', bench.x - 1, bench.y - 12, 3, 1);

  // Bak air dan balok kayu.
  px(ctx, '#4a3a26', cx - 26, baseY - 7, 7, 7);
  px(ctx, '#7f8c91', cx - 25, baseY - 8, 5, 7);
  px(ctx, '#a9b6bb', cx - 25, baseY - 8, 5, 1);
  px(ctx, '#8a5f34', cx + 20, baseY - 4, 10, 3);
  px(ctx, '#a67a48', cx + 20, baseY - 5, 10, 1);
  return { canvas, meta: {} };
}
