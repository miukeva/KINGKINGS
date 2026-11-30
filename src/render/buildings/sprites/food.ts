import { OUTLINE } from '../constants';
import {
  chimney,
  face,
  groundDetails,
  hipRoof,
  isoBox,
  leftDoor,
  leftWindow,
  line,
  makeCanvas,
  point,
  px,
  rightWindow,
  shadow,
  stoneWalls,
  timberFrame,
} from '../primitives';
import type { BuildingSprite } from '../types';

export function drawMill(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(58, 74);
  const cx = 29;
  const baseY = 62;
  const hw = 0.66;
  const hh = 0.58;

  shadow(ctx, cx, baseY, 23);
  groundDetails(ctx, cx, baseY, 15);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.04,
    hh: hh + 0.03,
    height: 4,
    left: '#7b7264',
    right: '#5a5348',
    top: '#918676',
  });
  isoBox(ctx, {
    cx,
    baseY: baseY - 4,
    hw,
    hh,
    height: 34,
    left: '#aaa18f',
    right: '#857c6c',
  });
  stoneWalls(ctx, cx, baseY - 4, hw, hh, 34, '#aaa18f', '#857c6c');

  // Pintu melengkung dan jendela kecil.
  leftDoor(ctx, cx, baseY - 4, hh, -0.24, 0.14, 11, '#3a2a1a', '#5e4227');
  rightWindow(ctx, cx, baseY - 4, hw, -0.24, 0.12, 22, 5, false);
  leftWindow(ctx, cx, baseY - 4, hh, -0.32, -0.02, 20, 5, false);

  // Balkon kayu mengelilingi bagian atas.
  const balY = baseY - 4 - 25;
  isoBox(ctx, {
    cx,
    baseY: balY,
    hw: hw + 0.12,
    hh: hh + 0.1,
    height: 2,
    left: '#7b5530',
    right: '#5c3d20',
    top: '#93683b',
  });
  for (let i = 0; i < 7; i++) {
    const t = -0.72 + i * 0.24;
    const p = point(cx, balY, t, hh + 0.1);
    px(ctx, '#5a3a1d', p.x, p.y - 5, 1, 5);
    const q = point(cx, balY, hw + 0.12, t);
    px(ctx, '#4b2f17', q.x, q.y - 5, 1, 5);
  }

  hipRoof(ctx, cx, baseY - 4, hw, hh, 34, 0.2, 15, {
    base: '#7c5a38',
    dark: '#4c331d',
    light: '#9c7649',
    ridge: '#b08a58',
  });

  // Karung gandum di kaki kincir.
  px(ctx, '#4a3a26', cx + 19, baseY - 8, 7, 8);
  px(ctx, '#cbbd9f', cx + 20, baseY - 9, 5, 8);
  px(ctx, '#f1e8d3', cx + 21, baseY - 10, 3, 3);
  px(ctx, '#8a7651', cx + 20, baseY - 3, 5, 2);

  const hub = point(cx, baseY - 4, 0, hh + 0.04, 30);
  return { canvas, meta: { millHub: { x: hub.x, y: hub.y } } };
}

export function drawBakery(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(60, 64);
  const cx = 30;
  const baseY = 54;
  const hw = 0.76;
  const hh = 0.64;

  shadow(ctx, cx, baseY, 24);
  groundDetails(ctx, cx, baseY, 18);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.04,
    hh: hh + 0.03,
    height: 5,
    left: '#7e7464',
    right: '#5e5548',
    top: '#948977',
  });
  isoBox(ctx, {
    cx,
    baseY: baseY - 5,
    hw,
    hh,
    height: 20,
    left: '#bd7248',
    right: '#94512f',
  });
  stoneWalls(ctx, cx, baseY - 5, hw, hh, 20, '#bd7248', '#94512f');

  // Oven menyala di balik pintu.
  leftDoor(ctx, cx, baseY - 5, hh, -0.48, -0.05, 12, '#3a2210', '#5e3a1c');
  const fire = point(cx, baseY - 5, -0.33, hh, 2);
  px(ctx, '#ff7a2a', fire.x - 2, fire.y - 3, 5, 4);
  px(ctx, '#ffd25a', fire.x - 1, fire.y - 2, 3, 2);

  // Jendela etalase dengan roti.
  rightWindow(ctx, cx, baseY - 5, hw, -0.3, 0.22, 9, 8);
  px(ctx, '#f0a95a', point(cx, baseY - 5, hw, -0.2, 11).x, point(cx, baseY - 5, hw, -0.2, 11).y, 3, 2);
  px(ctx, '#f7c983', point(cx, baseY - 5, hw, 0.05, 10).x, point(cx, baseY - 5, hw, 0.05, 10).y, 2, 2);

  hipRoof(ctx, cx, baseY - 5, hw, hh, 20, 0.18, 14, {
    base: '#a8462f',
    dark: '#74291c',
    light: '#c76247',
    ridge: '#d87d5c',
  });

  // Kanopi bergaris merah-putih di atas pintu.
  for (let i = 0; i < 6; i++) {
    const color = i % 2 === 0 ? '#c04536' : '#f0e3cc';
    const p = point(cx, baseY - 5, -0.62 + i * 0.1, hh, 14);
    px(ctx, color, p.x, p.y, 3, 2);
  }
  line(ctx, '#3a2014', point(cx, baseY - 5, -0.62, hh, 14), point(cx, baseY - 5, -0.02, hh, 14), 1);

  const smoke = chimney(ctx, cx, baseY - 5, 0.34, -0.18, 22, 12, true);
  return { canvas, meta: { smoke: { x: smoke.x, y: smoke.y } } };
}

export function drawKitchen(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(56, 62);
  const cx = 28;
  const baseY = 52;
  const hw = 0.68;
  const hh = 0.58;

  shadow(ctx, cx, baseY, 22);
  groundDetails(ctx, cx, baseY, 21);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.04,
    hh: hh + 0.03,
    height: 5,
    left: '#7c7263',
    right: '#5b5245',
    top: '#928674',
  });
  isoBox(ctx, {
    cx,
    baseY: baseY - 5,
    hw,
    hh,
    height: 17,
    left: '#b9ad92',
    right: '#918670',
  });
  stoneWalls(ctx, cx, baseY - 5, hw, hh, 17, '#b9ad92', '#918670');
  timberFrame(ctx, cx, baseY - 5, hw, hh, 17, '#aa9e84', '#877c68');

  leftDoor(ctx, cx, baseY - 5, hh, -0.38, 0.0, 10, '#3a2514', '#63401f');
  rightWindow(ctx, cx, baseY - 5, hw, -0.18, 0.22, 8, 6);
  leftWindow(ctx, cx, baseY - 5, hh, 0.22, 0.5, 8, 6);

  hipRoof(ctx, cx, baseY - 5, hw, hh, 17, 0.16, 12, {
    base: '#6e5a44',
    dark: '#443627',
    light: '#8f7758',
    ridge: '#a58a66',
  });

  // Cerobong besar dan kuali di depan dapur.
  const smoke = chimney(ctx, cx, baseY - 5, -0.36, -0.2, 19, 14, true);
  const pot = point(cx, baseY - 5, 0.3, hh + 0.3, 0);
  ctx.fillStyle = '#3a2314';
  ctx.beginPath();
  ctx.ellipse(pot.x, pot.y - 1, 8, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a2c';
  ctx.beginPath();
  ctx.ellipse(pot.x, pot.y - 1, 7, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1a0d';
  ctx.beginPath();
  ctx.ellipse(pot.x, pot.y - 2, 5, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, '#ff7a2a', pot.x - 3, pot.y + 2, 6, 2);
  px(ctx, '#ffd25a', pot.x - 1, pot.y + 2, 2, 1);
  return { canvas, meta: { smoke: { x: smoke.x, y: smoke.y } } };
}

export function drawSmokehouse(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(54, 64);
  const cx = 27;
  const baseY = 54;
  const hw = 0.66;
  const hh = 0.56;

  shadow(ctx, cx, baseY, 20);
  groundDetails(ctx, cx, baseY, 27);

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
    height: 15,
    left: '#9b8b76',
    right: '#796a58',
  });
  stoneWalls(ctx, cx, baseY - 4, hw, hh, 15, '#9b8b76', '#796a58');

  leftDoor(ctx, cx, baseY - 4, hh, -0.34, -0.02, 10, '#2e1c10', '#4a2f1a');
  rightWindow(ctx, cx, baseY - 4, hw, -0.3, 0.04, 6, 6);

  hipRoof(ctx, cx, baseY - 4, hw, hh, 15, 0.16, 10, {
    base: '#6d5a44',
    dark: '#453729',
    light: '#8d765b',
    ridge: '#a58d6f',
  });

  // Cerobong asap besar: inti rumah asap.
  const chimneyBase = isoBox(ctx, {
    cx: cx + 6,
    baseY: baseY - 4,
    hw: 0.22,
    hh: 0.18,
    height: 25,
    left: '#8a6a4c',
    right: '#664c34',
    top: '#a6845f',
  });
  px(ctx, '#2f251c', chimneyBase.w1.x, chimneyBase.w1.y - 2, Math.max(2, chimneyBase.e1.x - chimneyBase.w1.x), 3);

  // Ikan dan daging diasap menggantung di sisi.
  for (let i = 0; i < 3; i++) {
    const p = point(cx, baseY - 4, -0.92 - i * 0.02, hh - 0.05 - i * 0.16, 14);
    px(ctx, '#4a2e17', p.x, p.y, 1, 4);
    px(ctx, '#b86a4a', p.x - 1, p.y + 3, 3, 4);
    px(ctx, '#d98c66', p.x, p.y + 4, 1, 2);
  }

  return { canvas, meta: { smoke: { x: chimneyBase.w1.x + 2, y: chimneyBase.w1.y - 3 } } };
}

export function drawWell(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(40, 46);
  const cx = 20;
  const baseY = 38;

  shadow(ctx, cx, baseY, 15);
  groundDetails(ctx, cx, baseY, 30);

  // Dinding sumur batu.
  ctx.fillStyle = '#5b5448';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 1, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a8172';
  ctx.fillRect(cx - 11, baseY - 9, 22, 8);
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 9, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#7a7264';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 2, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Batu-batu pada dinding.
  for (let i = 0; i < 5; i++) {
    const x = cx - 10 + i * 4;
    px(ctx, '#6b6457', x, baseY - 8, 3, 1);
    px(ctx, '#a49a88', x, baseY - 7, 3, 1);
  }

  // Air di dalam sumur.
  ctx.fillStyle = '#17384d';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 9, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, '#4d8aa8', cx - 3, baseY - 10, 5, 1);

  // Tiang dan atap kecil.
  px(ctx, '#4a2e17', cx - 10, baseY - 25, 2, 16);
  px(ctx, '#4a2e17', cx + 8, baseY - 25, 2, 16);
  px(ctx, '#8a5c30', cx - 9, baseY - 24, 1, 15);
  px(ctx, '#8a5c30', cx + 9, baseY - 24, 1, 15);
  px(ctx, '#5a3a1d', cx - 10, baseY - 21, 20, 2);
  px(ctx, '#8a5c30', cx - 10, baseY - 22, 20, 1);

  // Atap dua sisi.
  face(ctx, '#a8462f', [
    { x: cx - 13, y: baseY - 25 },
    { x: cx + 13, y: baseY - 25 },
    { x: cx + 8, y: baseY - 33 },
    { x: cx - 8, y: baseY - 33 },
  ]);
  face(ctx, '#7d2e20', [
    { x: cx - 13, y: baseY - 25 },
    { x: cx + 13, y: baseY - 25 },
    { x: cx + 15, y: baseY - 23 },
    { x: cx - 15, y: baseY - 23 },
  ]);
  px(ctx, '#d16a4d', cx - 9, baseY - 30, 18, 1);

  // Tali dan ember.
  line(ctx, '#c9b58f', { x: cx, y: baseY - 23 }, { x: cx, y: baseY - 13 }, 1);
  px(ctx, '#4a2e17', cx - 3, baseY - 13, 6, 4);
  px(ctx, '#8a5c30', cx - 2, baseY - 12, 4, 3);
  px(ctx, '#c9b58f', cx - 3, baseY - 10, 6, 1);
  return { canvas, meta: {} };
}
