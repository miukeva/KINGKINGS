import {
  clipped,
  face,
  groundDetails,
  hipRoof,
  isoBox,
  leftDoor,
  line,
  makeCanvas,
  plankWalls,
  point,
  px,
  rightWindow,
  shadow,
  stoneWalls,
  timberFrame,
} from '../primitives';
import type { BuildingSprite } from '../types';

export function drawStorehouse(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(68, 62);
  const cx = 34;
  const baseY = 52;
  const hw = 1.0;
  const hh = 0.72;

  shadow(ctx, cx, baseY, 27);
  groundDetails(ctx, cx, baseY, 9);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.04,
    hh: hh + 0.03,
    height: 5,
    left: '#7b7162',
    right: '#5c5448',
    top: '#918675',
  });
  isoBox(ctx, {
    cx,
    baseY: baseY - 5,
    hw,
    hh,
    height: 21,
    left: '#a37a48',
    right: '#7e5a32',
  });
  plankWalls(ctx, cx, baseY - 5, hw, hh, 21, '#a37a48', '#7e5a32', 6);
  timberFrame(ctx, cx, baseY - 5, hw, hh, 21, '#98703f', '#74522c');

  // Pintu ganda gudang dengan engsel besi.
  const doorOuter = [
    point(cx, baseY - 5, -0.32, hh),
    point(cx, baseY - 5, 0.32, hh),
    point(cx, baseY - 5, 0.32, hh, 16),
    point(cx, baseY - 5, -0.32, hh, 16),
  ];
  face(ctx, '#3a2412', doorOuter, false);
  const door = [
    point(cx, baseY - 5, -0.28, hh - 0.01),
    point(cx, baseY - 5, 0.28, hh - 0.01),
    point(cx, baseY - 5, 0.28, hh - 0.01, 15),
    point(cx, baseY - 5, -0.28, hh - 0.01, 15),
  ];
  face(ctx, '#6b4524', door);
  clipped(ctx, door, () => {
    line(ctx, '#301b0c', point(cx, baseY - 5, 0, hh, 0), point(cx, baseY - 5, 0, hh, 15), 1.2);
    for (const h of [5, 10]) {
      line(ctx, '#2c2a28', point(cx, baseY - 5, -0.26, hh, h), point(cx, baseY - 5, -0.04, hh, h), 1);
      line(ctx, '#2c2a28', point(cx, baseY - 5, 0.04, hh, h), point(cx, baseY - 5, 0.26, hh, h), 1);
    }
    px(ctx, '#e6b54a', point(cx, baseY - 5, -0.04, hh, 7).x, point(cx, baseY - 5, -0.04, hh, 7).y, 2, 2);
  });

  hipRoof(
    ctx,
    cx,
    baseY - 5,
    hw,
    hh,
    21,
    0.17,
    14,
    {
      base: '#7a5836',
      dark: '#4e3620',
      light: '#9b764c',
      ridge: '#b38f60',
    },
    0.58,
  );

  // Tong dan peti di depan gudang.
  px(ctx, '#3c2714', cx + 24, baseY - 11, 8, 9);
  px(ctx, '#6f4a28', cx + 25, baseY - 10, 6, 7);
  px(ctx, '#2c2a28', cx + 24, baseY - 9, 8, 1);
  px(ctx, '#2c2a28', cx + 24, baseY - 5, 8, 1);
  px(ctx, '#8a6136', cx - 29, baseY - 8, 8, 7);
  px(ctx, '#b08148', cx - 28, baseY - 8, 6, 1);
  px(ctx, '#4a3018', cx - 29, baseY - 3, 8, 2);
  return { canvas, meta: {} };
}

export function drawGranary(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(50, 58);
  const cx = 25;
  const groundY = 50;

  shadow(ctx, cx, groundY, 19);
  groundDetails(ctx, cx, groundY, 12);

  // Empat tiang batu (staddle stones) agar lumbung terangkat dari tanah.
  const posts: [number, number][] = [
    [-0.5, 0.42],
    [0.5, 0.42],
    [0.5, -0.42],
    [-0.5, -0.42],
  ];
  for (const [u, v] of posts) {
    const py = point(cx, groundY, u, v).y;
    isoBox(ctx, {
      cx,
      baseY: py,
      hw: 0.1,
      hh: 0.08,
      height: 8,
      left: '#8a8172',
      right: '#665f52',
      top: '#a29886',
    });
  }

  const platformY = groundY - 8;
  isoBox(ctx, {
    cx,
    baseY: platformY,
    hw: 0.7,
    hh: 0.6,
    height: 3,
    left: '#8d663d',
    right: '#6a4827',
    top: '#a87d4c',
  });

  isoBox(ctx, {
    cx,
    baseY: platformY - 3,
    hw: 0.64,
    hh: 0.54,
    height: 15,
    left: '#b08652',
    right: '#8a6236',
  });
  plankWalls(ctx, cx, platformY - 3, 0.64, 0.54, 15, '#b08652', '#8a6236', 5);
  leftDoor(ctx, cx, platformY - 3, 0.54, -0.3, 0.06, 9, '#3a2210', '#6b4524');

  hipRoof(ctx, cx, platformY - 3, 0.64, 0.54, 15, 0.16, 11, {
    base: '#b58a43',
    dark: '#7f5c28',
    light: '#d3aa60',
    ridge: '#e2c079',
  });

  // Tangga kayu menuju lumbung.
  for (let i = 0; i < 5; i++) {
    const y = groundY - 2 - i * 2;
    px(ctx, '#5a3a1d', cx - 24 + i, y, 8, 1);
    px(ctx, '#8a5c30', cx - 23 + i, y, 6, 1);
  }
  line(ctx, '#4a2e17', { x: cx - 24, y: groundY }, { x: cx - 18, y: groundY - 12 }, 1.4);
  line(ctx, '#4a2e17', { x: cx - 17, y: groundY }, { x: cx - 11, y: groundY - 12 }, 1.4);
  return { canvas, meta: {} };
}

export function drawSilo(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(50, 84);
  const cx = 25;
  const baseY = 76;
  const hw = 0.52;
  const hh = 0.46;

  shadow(ctx, cx, baseY, 18);
  groundDetails(ctx, cx, baseY, 36);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.06,
    hh: hh + 0.05,
    height: 5,
    left: '#7a7162',
    right: '#5b5448',
    top: '#908474',
  });
  isoBox(ctx, {
    cx,
    baseY: baseY - 5,
    hw,
    hh,
    height: 44,
    left: '#c9b481',
    right: '#a58f60',
  });
  // Gelang penguat silo.
  for (const h of [8, 18, 28, 38]) {
    line(ctx, '#6f5a34', point(cx, baseY - 5, -hw, hh, h), point(cx, baseY - 5, hw, hh, h), 1.4);
    line(ctx, '#6f5a34', point(cx, baseY - 5, hw, -hh, h), point(cx, baseY - 5, hw, hh, h), 1.2);
  }
  leftDoor(ctx, cx, baseY - 5, hh, -0.22, 0.12, 10, '#3a2a1a', '#5e4227');
  rightWindow(ctx, cx, baseY - 5, hw, -0.2, 0.06, 28, 4, false);

  // Tangga samping.
  for (let i = 0; i < 7; i++) {
    const p = point(cx, baseY - 5, hw + 0.05, hh - 0.1, 5 + i * 5);
    px(ctx, '#5a3a1d', p.x, p.y, 6, 1);
    px(ctx, '#8a5c30', p.x + 1, p.y, 4, 1);
  }
  line(
    ctx,
    '#4a2e17',
    point(cx, baseY - 5, hw + 0.13, hh - 0.12, 4),
    point(cx, baseY - 5, hw + 0.13, hh - 0.12, 42),
    1.2,
  );

  hipRoof(ctx, cx, baseY - 5, hw, hh, 44, 0.14, 12, {
    base: '#7c5a38',
    dark: '#4c331d',
    light: '#9c7649',
    ridge: '#b08a58',
  });
  // Penutup puncak dan bendera kecil.
  px(ctx, '#d7ac48', cx - 1, baseY - 62, 3, 2);
  line(ctx, '#4a2e17', { x: cx, y: baseY - 62 }, { x: cx, y: baseY - 68 }, 1);
  px(ctx, '#b84438', cx + 1, baseY - 68, 4, 3);
  return { canvas, meta: {} };
}

export function drawCellar(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(58, 48);
  const cx = 29;
  const baseY = 40;
  const hw = 0.7;
  const hh = 0.56;

  shadow(ctx, cx, baseY, 22);
  // Gundukan tanah di belakang gudang.
  ctx.fillStyle = '#4f6b33';
  ctx.beginPath();
  ctx.ellipse(cx + 2, baseY - 6, 24, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5f7d3e';
  ctx.beginPath();
  ctx.ellipse(cx - 2, baseY - 9, 19, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  groundDetails(ctx, cx, baseY, 39);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.04,
    hh: hh + 0.03,
    height: 3,
    left: '#7d7465',
    right: '#5e564a',
    top: '#928876',
  });
  isoBox(ctx, {
    cx,
    baseY: baseY - 3,
    hw,
    hh,
    height: 10,
    left: '#8f8471',
    right: '#6f6656',
  });
  stoneWalls(ctx, cx, baseY - 3, hw, hh, 10, '#8f8471', '#6f6656');

  // Pintu melengkung kayu dengan lengkung batu.
  leftDoor(ctx, cx, baseY - 3, hh, -0.3, 0.1, 8, '#3a2a1a', '#5a3a1d');
  const arch = point(cx, baseY - 3, -0.1, hh, 11);
  ctx.strokeStyle = '#b3a58c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(arch.x, arch.y + 4, 9, Math.PI, 0);
  ctx.stroke();

  // Atap tanah berumput rendah.
  hipRoof(ctx, cx, baseY - 3, hw, hh, 10, 0.14, 6, {
    base: '#527036',
    dark: '#354c22',
    light: '#6b8c48',
    ridge: '#86a95f',
  });

  // Tong dan karung di samping pintu.
  px(ctx, '#4a2e17', cx + 19, baseY - 9, 7, 9);
  px(ctx, '#8a5f34', cx + 20, baseY - 10, 5, 9);
  px(ctx, '#b08048', cx + 20, baseY - 6, 5, 1);
  px(ctx, '#b08048', cx + 20, baseY - 3, 5, 1);
  px(ctx, '#cbbd9f', cx - 25, baseY - 6, 7, 6);
  px(ctx, '#e8dcc2', cx - 24, baseY - 7, 5, 4);
  return { canvas, meta: {} };
}
