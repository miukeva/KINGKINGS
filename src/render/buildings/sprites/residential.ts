import {
  chimney,
  groundDetails,
  hipRoof,
  isoBox,
  leftDoor,
  leftWindow,
  makeCanvas,
  point,
  px,
  rightWindow,
  shadow,
  stoneWalls,
  timberFrame,
} from '../primitives';
import type { BuildingSprite } from '../types';

export function drawHouse(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(58, 68);
  const cx = 29;
  const baseY = 58;
  const hw = 0.72;
  const hh = 0.64;

  shadow(ctx, cx, baseY, 23);
  groundDetails(ctx, cx, baseY, 3);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.05,
    hh: hh + 0.04,
    height: 5,
    left: '#7c7364',
    right: '#5d564a',
    top: '#938878',
  });
  stoneWalls(ctx, cx, baseY - 5, hw, hh, 4, '#7c7364', '#5d564a');

  isoBox(ctx, {
    cx,
    baseY: baseY - 5,
    hw,
    hh,
    height: 18,
    left: '#ebdfc4',
    right: '#cbbd9f',
  });
  timberFrame(ctx, cx, baseY - 5, hw, hh, 18, '#e0d2b4', '#bfb08f');

  leftDoor(ctx, cx, baseY - 5, hh, -0.54, -0.1, 11);
  leftWindow(ctx, cx, baseY - 5, hh, 0.22, 0.58, 9, 7);
  rightWindow(ctx, cx, baseY - 5, hw, -0.34, 0.16, 8, 8);

  hipRoof(ctx, cx, baseY - 5, hw, hh, 18, 0.18, 15, {
    base: '#b14b32',
    dark: '#7d2e20',
    light: '#d16a4d',
    ridge: '#e08a66',
  });

  const smoke = chimney(ctx, cx, baseY - 5, 0.36, -0.2, 22, 11, true);
  return { canvas, meta: { smoke: { x: smoke.x, y: smoke.y } } };
}

export function drawCottage(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(50, 58);
  const cx = 25;
  const baseY = 49;
  const hw = 0.62;
  const hh = 0.54;

  shadow(ctx, cx, baseY, 19);
  groundDetails(ctx, cx, baseY, 6);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.04,
    hh: hh + 0.03,
    height: 4,
    left: '#7a7162',
    right: '#5b5448',
    top: '#908474',
  });
  isoBox(ctx, {
    cx,
    baseY: baseY - 4,
    hw,
    hh,
    height: 15,
    left: '#e4d5b5',
    right: '#c4b492',
  });
  timberFrame(ctx, cx, baseY - 4, hw, hh, 15, '#d8c8a6', '#b5a482');
  leftDoor(ctx, cx, baseY - 4, hh, -0.42, -0.02, 10, '#3a2210', '#5d3a1e');
  leftWindow(ctx, cx, baseY - 4, hh, 0.3, 0.55, 7, 6);
  rightWindow(ctx, cx, baseY - 4, hw, -0.2, 0.2, 7, 6);

  hipRoof(ctx, cx, baseY - 4, hw, hh, 15, 0.17, 13, {
    base: '#b0843f',
    dark: '#7b5926',
    light: '#d2a75c',
    ridge: '#e2c17a',
  });

  // Tunggul kayu kecil di samping pondok.
  px(ctx, '#4a3018', cx + 18, baseY - 4, 6, 4);
  px(ctx, '#8a5f34', cx + 18, baseY - 4, 6, 1);
  px(ctx, '#d8b37c', cx + 18, baseY - 5, 2, 1);

  const smoke = chimney(ctx, cx, baseY - 4, -0.34, -0.12, 19, 9, false);
  return { canvas, meta: { smoke: { x: smoke.x, y: smoke.y } } };
}

export function drawLonghouse(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(82, 64);
  const cx = 41;
  const baseY = 54;
  const hw = 1.32;
  const hh = 0.62;

  shadow(ctx, cx, baseY, 32);
  groundDetails(ctx, cx, baseY, 21);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.05,
    hh: hh + 0.04,
    height: 5,
    left: '#7c7364',
    right: '#5d564a',
    top: '#938878',
  });
  isoBox(ctx, {
    cx,
    baseY: baseY - 5,
    hw,
    hh,
    height: 16,
    left: '#e6d4ae',
    right: '#c6b28b',
  });
  timberFrame(ctx, cx, baseY - 5, hw, hh, 16, '#dcc9a3', '#bba781');

  leftDoor(ctx, cx, baseY - 5, hh, -0.82, -0.46, 11);
  leftDoor(ctx, cx, baseY - 5, hh, 0.42, 0.78, 11, '#3b2412', '#5b3a1e');
  leftWindow(ctx, cx, baseY - 5, hh, -0.28, -0.02, 8, 6);
  rightWindow(ctx, cx, baseY - 5, hw, -0.36, 0.14, 8, 7);

  // Tenggeran kayu dan guci di sisi rumah.
  px(ctx, '#5a3a1d', cx + 28, baseY - 4, 10, 3);
  px(ctx, '#8a5f34', cx + 28, baseY - 5, 10, 2);
  px(ctx, '#6b4a26', cx - 38, baseY - 7, 6, 7);
  px(ctx, '#8f6a3c', cx - 37, baseY - 8, 4, 7);

  hipRoof(ctx, cx, baseY - 5, hw, hh, 16, 0.2, 14, {
    base: '#a67c3f',
    dark: '#74531f',
    light: '#c9a05c',
    ridge: '#dfbd7d',
  });

  const smoke = chimney(ctx, cx, baseY - 5, 0.62, -0.18, 22, 10, true);
  return { canvas, meta: { smoke: { x: smoke.x, y: smoke.y } } };
}

export function drawManor(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(66, 84);
  const cx = 33;
  const baseY = 72;
  const hw = 0.86;
  const hh = 0.6;

  shadow(ctx, cx, baseY, 26);
  groundDetails(ctx, cx, baseY, 24);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.06,
    hh: hh + 0.05,
    height: 5,
    left: '#857b6b',
    right: '#655d50',
    top: '#9c917f',
  });
  isoBox(ctx, {
    cx,
    baseY: baseY - 5,
    hw,
    hh,
    height: 35,
    left: '#e9dabc',
    right: '#c9b593',
  });
  stoneWalls(ctx, cx, baseY - 5, hw, hh, 12, '#9d907c', '#7b7060');
  timberFrame(ctx, cx, baseY - 17, hw, hh, 17, '#e2d1ae', '#c2ae88');

  // Lantai bawah: pintu utama dan dua jendela.
  leftDoor(ctx, cx, baseY - 5, hh, -0.28, 0.08, 13, '#3a2210', '#5c3a1c');
  leftWindow(ctx, cx, baseY - 5, hh, -0.66, -0.42, 6, 6);
  rightWindow(ctx, cx, baseY - 5, hw, -0.42, -0.12, 6, 6);
  // Lantai atas: deretan jendela dan balkon.
  leftWindow(ctx, cx, baseY - 17, hh, -0.56, -0.28, 5, 7);
  leftWindow(ctx, cx, baseY - 17, hh, 0.12, 0.4, 5, 7);
  rightWindow(ctx, cx, baseY - 17, hw, -0.4, -0.08, 5, 7);
  rightWindow(ctx, cx, baseY - 17, hw, 0.16, 0.42, 5, 7);

  const balconyY = baseY - 17;
  isoBox(ctx, {
    cx,
    baseY: balconyY,
    hw: hw + 0.1,
    hh: hh + 0.08,
    height: 2,
    left: '#7b5530',
    right: '#5c3d20',
    top: '#93683b',
  });
  for (let i = 0; i < 8; i++) {
    const t = -0.76 + i * 0.22;
    const p = point(cx, balconyY, t, hh + 0.08);
    px(ctx, '#5a3a1d', p.x, p.y - 5, 1, 5);
  }

  hipRoof(ctx, cx, baseY - 5, hw, hh, 35, 0.2, 15, {
    base: '#a94a32',
    dark: '#772e20',
    light: '#cc6a4b',
    ridge: '#e28d68',
  });

  const smoke = chimney(ctx, cx, baseY - 5, 0.5, -0.2, 46, 10, true);
  chimney(ctx, cx, baseY - 5, -0.58, -0.12, 46, 9, false);
  return { canvas, meta: { smoke: { x: smoke.x, y: smoke.y } } };
}
