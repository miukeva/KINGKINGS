import { OUTLINE } from '../constants';
import {
  clipped,
  face,
  groundDetails,
  hipRoof,
  isoBox,
  leftDoor,
  lerp,
  line,
  makeCanvas,
  path,
  plankWalls,
  point,
  px,
  rightWindow,
  shadow,
  stoneWalls,
} from '../primitives';
import type { BuildingSprite } from '../types';

export function drawPlaza(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(66, 44);
  const cx = 33;
  const baseY = 32;

  shadow(ctx, cx, baseY + 2, 28);

  // Lantai batu berubin.
  isoBox(ctx, {
    cx,
    baseY,
    hw: 1.1,
    hh: 0.82,
    height: 3,
    left: '#9d968a',
    right: '#7d776c',
    top: '#b3ac9e',
  });
  clipped(
    ctx,
    [
      point(cx, baseY, -1.1, 0.82, 3),
      point(cx, baseY, 1.1, 0.82, 3),
      point(cx, baseY, 1.1, -0.82, 3),
      point(cx, baseY, -1.1, -0.82, 3),
    ],
    () => {
      for (let i = -3; i <= 3; i++) {
        line(
          ctx,
          'rgba(80, 74, 64, 0.35)',
          point(cx, baseY, i * 0.3 - 0.9, 0.82, 3),
          point(cx, baseY, i * 0.3 + 0.9, -0.82, 3),
          0.8,
        );
      }
    },
  );

  // Air mancur batu di tengah.
  ctx.fillStyle = '#6f6a5f';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 4, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8f897a';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 5, 9, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7d96';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 5, 6, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#76b6cc';
  ctx.beginPath();
  ctx.ellipse(cx - 1, baseY - 5, 3, 1, 0, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, '#9d968a', cx - 2, baseY - 13, 4, 8);
  px(ctx, '#b3ac9e', cx - 1, baseY - 14, 2, 8);
  px(ctx, '#8fd0e2', cx - 1, baseY - 16, 2, 3);

  // Tanaman hias dan bangku batu.
  for (const [dx, dy] of [
    [-19, -4],
    [18, -6],
  ]) {
    px(ctx, '#3d6a2c', cx + dx, baseY + dy, 6, 4);
    px(ctx, '#5d9440', cx + dx + 1, baseY + dy - 2, 4, 3);
    px(ctx, '#d7ac48', cx + dx + 2, baseY + dy - 2, 1, 1);
  }
  px(ctx, '#5a3a1d', cx - 23, baseY - 7, 8, 2);
  px(ctx, '#6b4425', cx + 16, baseY - 9, 8, 2);
  px(ctx, '#4a2e17', cx - 23, baseY - 5, 1, 3);
  px(ctx, '#4a2e17', cx + 16, baseY - 7, 1, 3);

  // Umbul-umbul kecil di sudut alun-alun.
  line(ctx, '#4a2e17', { x: cx - 26, y: baseY - 4 }, { x: cx - 26, y: baseY - 22 }, 1.2);
  px(ctx, '#b84438', cx - 25, baseY - 22, 7, 4);
  px(ctx, '#d7ac48', cx - 24, baseY - 21, 3, 2);
  line(ctx, '#4a2e17', { x: cx + 25, y: baseY - 4 }, { x: cx + 25, y: baseY - 20 }, 1.2);
  px(ctx, '#2d527c', cx + 18, baseY - 20, 7, 4);
  return { canvas, meta: {} };
}

export function drawChapel(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(56, 90);
  const cx = 28;
  const baseY = 80;
  const hw = 0.72;
  const hh = 0.52;

  shadow(ctx, cx, baseY, 22);
  groundDetails(ctx, cx, baseY, 42);

  isoBox(ctx, {
    cx,
    baseY,
    hw: hw + 0.04,
    hh: hh + 0.03,
    height: 4,
    left: '#847b6c',
    right: '#645c50',
    top: '#998f7e',
  });
  isoBox(ctx, {
    cx,
    baseY: baseY - 4,
    hw,
    hh,
    height: 19,
    left: '#ddd2ba',
    right: '#bbaf95',
  });
  stoneWalls(ctx, cx, baseY - 4, hw, hh, 19, '#ddd2ba', '#bbaf95');

  leftDoor(ctx, cx, baseY - 4, hh, -0.3, 0.08, 12, '#3a2a1a', '#5e4227');
  rightWindow(ctx, cx, baseY - 4, hw, -0.32, -0.02, 8, 8, false);

  // Jendela kaca patri di sisi kanan.
  const glass = point(cx, baseY - 4, hw, 0.16, 8);
  px(ctx, '#3a2a1a', glass.x, glass.y, 6, 9);
  px(ctx, '#4d6f9c', glass.x + 1, glass.y + 1, 4, 7);
  px(ctx, '#b84438', glass.x + 1, glass.y + 2, 4, 2);
  px(ctx, '#d7ac48', glass.x + 1, glass.y + 5, 4, 1);

  hipRoof(ctx, cx, baseY - 4, hw, hh, 19, 0.18, 15, {
    base: '#6b5f8c',
    dark: '#463c62',
    light: '#8c80aa',
    ridge: '#a79bc2',
  });

  // Menara lonceng di depan kiri.
  const towerCx = cx - 13;
  const towerBase = baseY - 2;
  isoBox(ctx, {
    cx: towerCx,
    baseY: towerBase,
    hw: 0.32,
    hh: 0.28,
    height: 38,
    left: '#e2d7c0',
    right: '#bfb298',
  });
  stoneWalls(ctx, towerCx, towerBase, 0.32, 0.28, 38, '#e2d7c0', '#bfb298');
  // Lonceng terlihat di celah menara.
  const bell = point(towerCx, towerBase, 0, 0.28, 28);
  px(ctx, '#3a2a1a', bell.x - 3, bell.y - 2, 7, 9);
  px(ctx, '#d7ac48', bell.x - 2, bell.y - 1, 5, 7);
  px(ctx, '#f0d47e', bell.x - 1, bell.y, 3, 3);
  leftDoor(ctx, towerCx, towerBase, 0.28, -0.16, 0.16, 10, '#3a2a1a', '#5e4227');

  hipRoof(ctx, towerCx, towerBase, 0.32, 0.28, 38, 0.1, 14, {
    base: '#6b5f8c',
    dark: '#463c62',
    light: '#8c80aa',
    ridge: '#a79bc2',
  });
  // Salib di puncak menara.
  const top = point(towerCx, towerBase, 0, 0, 52);
  line(ctx, '#e6c96b', { x: top.x, y: top.y }, { x: top.x, y: top.y - 10 }, 2);
  line(ctx, '#e6c96b', { x: top.x - 4, y: top.y - 7 }, { x: top.x + 4, y: top.y - 7 }, 2);
  px(ctx, '#fff0b0', top.x - 1, top.y - 11, 2, 2);

  return { canvas, meta: {} };
}

export function drawMarket(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(72, 74);
  const cx = 36;
  const baseY = 62;

  shadow(ctx, cx, baseY, 29);
  groundDetails(ctx, cx, baseY, 14);

  // Panggung batu pendek sebagai lantai pasar.
  isoBox(ctx, {
    cx,
    baseY,
    hw: 0.98,
    hh: 0.98,
    height: 3,
    left: '#7f766a',
    right: '#5f574c',
    top: '#a49b88',
  });
  const floorY = baseY - 3;
  // Ubin lantai.
  for (let i = -3; i <= 3; i++) {
    line(ctx, 'rgba(70,62,50,0.35)', point(cx, floorY, i * 0.28, -0.95), point(cx, floorY, i * 0.28, 0.95), 1);
    line(ctx, 'rgba(70,62,50,0.35)', point(cx, floorY, -0.95, i * 0.28), point(cx, floorY, 0.95, i * 0.28), 1);
  }

  // Meja dagang.
  isoBox(ctx, {
    cx,
    baseY: floorY,
    hw: 0.58,
    hh: 0.28,
    height: 9,
    left: '#a8773f',
    right: '#7e5a32',
    top: '#c79a5a',
  });
  const top = point(cx, floorY, 0, 0, 9);
  // Dagangan: apel, roti, kubis.
  const goods: [number, number, string][] = [
    [-12, -1, '#d6453d'],
    [-8, 0, '#d6453d'],
    [-4, -2, '#e8c15a'],
    [0, -1, '#e8c15a'],
    [4, -2, '#7cbb4a'],
    [8, -1, '#7cbb4a'],
    [12, 0, '#c98a4b'],
  ];
  for (const [dx, dy, color] of goods) {
    px(ctx, color, top.x + dx, top.y + dy - 1, 3, 2);
    px(ctx, 'rgba(255,255,255,0.45)', top.x + dx, top.y + dy - 1, 1, 1);
  }

  // Tiang tenda.
  for (const [u, v] of [
    [-0.78, 0.62],
    [0.78, 0.62],
    [0.78, -0.62],
    [-0.78, -0.62],
  ] as [number, number][]) {
    const bottom = point(cx, floorY, u, v, 0);
    const topPt = point(cx, floorY, u, v, 22);
    line(ctx, '#2a1a0e', bottom, topPt, 3);
    line(ctx, '#8a5c30', { x: bottom.x - 0.5, y: bottom.y }, { x: topPt.x - 0.5, y: topPt.y }, 1);
  }

  // Tenda bergaris merah-krem.
  const ew = 0.86;
  const eh = 0.68;
  const eave = 22;
  const w = point(cx, floorY, -ew, eh, eave);
  const s = point(cx, floorY, ew, eh, eave);
  const e = point(cx, floorY, ew, -eh, eave);
  const n = point(cx, floorY, -ew, -eh, eave);
  const a = point(cx, floorY, -ew * 0.45, 0, eave + 11);
  const b = point(cx, floorY, ew * 0.45, 0, eave + 11);
  face(ctx, '#7d2b22', [n, e, b, a]);
  face(ctx, '#8d322a', [n, w, a]);
  face(ctx, '#a8402f', [s, e, b]);
  const front = [w, s, b, a];
  face(ctx, '#e9dcc0', front);
  const stripes = 8;
  for (let i = 0; i < stripes; i += 2) {
    const t0 = i / stripes;
    const t1 = (i + 1) / stripes;
    face(ctx, '#b8392b', [lerp(w, s, t0), lerp(w, s, t1), lerp(a, b, t1), lerp(a, b, t0)], false);
  }
  path(ctx, front);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1;
  ctx.stroke();
  line(ctx, '#f6ecd6', a, b, 2);

  // Tirai bergerigi di tepi depan.
  const scallops = 8;
  for (let i = 0; i < scallops; i++) {
    const p0 = lerp(w, s, i / scallops);
    const p1 = lerp(w, s, (i + 1) / scallops);
    const mid = lerp(p0, p1, 0.5);
    face(ctx, i % 2 === 0 ? '#b8392b' : '#e9dcc0', [p0, p1, { x: mid.x, y: mid.y + 4 }]);
  }

  // Bendera kecil di puncak.
  line(ctx, '#2a1a0e', b, { x: b.x, y: b.y - 9 }, 1);
  face(ctx, '#f0c64a', [
    { x: b.x, y: b.y - 9 },
    { x: b.x + 7, y: b.y - 7 },
    { x: b.x, y: b.y - 5 },
  ]);

  // Peti, tong, dan karung di depan pasar.
  px(ctx, '#3c2714', cx + 20, baseY - 12, 9, 10);
  px(ctx, '#7a5430', cx + 21, baseY - 11, 7, 8);
  px(ctx, '#2c2a28', cx + 20, baseY - 9, 9, 1);
  px(ctx, '#b5a37c', cx - 29, baseY - 9, 9, 8);
  px(ctx, '#d4c49a', cx - 28, baseY - 8, 6, 2);
  px(ctx, '#6b5a3a', cx - 29, baseY - 2, 9, 1);
  px(ctx, '#d6453d', cx - 18, baseY - 5, 3, 2);
  px(ctx, '#7cbb4a', cx - 15, baseY - 5, 3, 2);
  return { canvas, meta: {} };
}

export function drawWatchtower(): BuildingSprite {
  const { canvas, ctx } = makeCanvas(44, 92);
  const cx = 22;
  const baseY = 82;

  shadow(ctx, cx, baseY, 17);
  groundDetails(ctx, cx, baseY, 21);

  // Dasar batu.
  isoBox(ctx, {
    cx,
    baseY,
    hw: 0.42,
    hh: 0.42,
    height: 20,
    left: '#807767',
    right: '#5e574a',
    top: '#9b917e',
  });
  // Susunan batu.
  for (let i = 1; i < 4; i++) {
    const h = i * 5;
    line(ctx, 'rgba(40,34,26,0.45)', point(cx, baseY, -0.42, 0.42, h), point(cx, baseY, 0.42, 0.42, h), 1);
    line(ctx, 'rgba(40,34,26,0.45)', point(cx, baseY, 0.42, 0.42, h), point(cx, baseY, 0.42, -0.42, h), 1);
  }
  // Pintu kecil.
  const door = [
    point(cx, baseY, -0.12, 0.42),
    point(cx, baseY, 0.12, 0.42),
    point(cx, baseY, 0.12, 0.42, 9),
    point(cx, baseY, -0.12, 0.42, 9),
  ];
  face(ctx, '#3a2412', door);

  // Tiang penopang dan lantai kayu pengintai.
  const deckBase = baseY - 20;
  isoBox(ctx, {
    cx,
    baseY: deckBase,
    hw: 0.56,
    hh: 0.56,
    height: 4,
    left: '#8a5c30',
    right: '#6a4524',
    top: '#b0824c',
  });

  // Kamar pengintai.
  const roomBase = deckBase - 4;
  isoBox(ctx, {
    cx,
    baseY: roomBase,
    hw: 0.42,
    hh: 0.42,
    height: 15,
    left: '#a37a48',
    right: '#7e5a32',
  });
  plankWalls(ctx, cx, roomBase, 0.42, 0.42, 15, '#a37a48', '#7e5a32', 5);
  // Jendela pengintai.
  const win = [
    point(cx, roomBase, -0.2, 0.42, 6),
    point(cx, roomBase, 0.2, 0.42, 6),
    point(cx, roomBase, 0.2, 0.42, 12),
    point(cx, roomBase, -0.2, 0.42, 12),
  ];
  face(ctx, '#1d1610', win);
  px(ctx, '#ffd15c', point(cx, roomBase, 0, 0.42, 8).x, point(cx, roomBase, 0, 0.42, 8).y, 2, 2);

  hipRoof(
    ctx,
    cx,
    roomBase,
    0.42,
    0.42,
    15,
    0.2,
    12,
    {
      base: '#8a3a2a',
      dark: '#5c2418',
      light: '#b25a42',
      ridge: '#cf7a5c',
    },
    0.4,
  );

  // Tiang bendera.
  const top = point(cx, roomBase, 0, 0, 27);
  line(ctx, '#2a1a0e', top, { x: top.x, y: top.y - 12 }, 1);
  face(ctx, '#d6453d', [
    { x: top.x, y: top.y - 12 },
    { x: top.x + 9, y: top.y - 9 },
    { x: top.x, y: top.y - 6 },
  ]);
  return { canvas, meta: {} };
}
