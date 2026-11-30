import { BUILDINGS, isFlatBuilding } from '../data/buildings';
import { TILE_H, TILE_W } from '../render/art';
import { activeQuests, claimQuest, QUESTS, rewardText } from '../sim/quests';

import type { AppContext } from './context';
import { el, fmt, iconEl } from './dom';

export interface Hud {
  update(): void;
  frame(): void;
}

const TERRAIN_COLOR: Record<string, string> = {
  rumput: '#4f7d37',
  tanah: '#8a6d47',
  air: '#2a607c',
  hutan: '#2d4d20',
  jalan: '#b59a68',
};
const WINTER_COLOR: Record<string, string> = {
  rumput: '#dfe8ee',
  tanah: '#c9ced2',
  air: '#7fa9c0',
  hutan: '#a9bfae',
  jalan: '#cfc9bb',
};

/** Widget Titah Raja (tujuan dan hadiah) dan minimap peta. */
export function createHud(app: AppContext): Hud {
  /* ---------------- Titah ---------------- */
  let questCollapsed = false;
  const QUEST_LIMIT = 2;
  const questRoot = el('div', { id: 'quest-widget', class: 'quest-widget' });

  const renderQuests = (): void => {
    const world = app.sim.world;
    const views = activeQuests(world, QUEST_LIMIT);
    const claimable = views.filter((v) => v.done).length;
    const head = el(
      'button',
      {
        class: 'quest-head',
        tip: 'Titah raja: tujuan jangka pendek dengan hadiah nyata. Klik untuk melipat.',
        on: {
          click: () => {
            questCollapsed = !questCollapsed;
            renderQuests();
          },
        },
      },
      [
        iconEl(app.renderer.art.extra.scroll, 'quest-head-icon', ''),
        el('span', { class: 'quest-head-title', text: 'Titah Raja' }),
        el('span', { class: 'quest-head-count', text: `${world.questsClaimed.length}/${QUESTS.length}` }),
        claimable > 0 ? el('span', { class: 'quest-badge', text: String(claimable) }) : null,
        el('span', { class: 'quest-caret', text: questCollapsed ? '▸' : '▾' }),
      ],
    );
    const body = el('div', { class: 'quest-body' });
    if (views.length === 0) {
      body.append(el('div', { class: 'quest-empty', text: 'Semua titah telah dituntaskan. Kerajaan makmur!' }));
    }
    for (const v of views) {
      const ratio = Math.max(0, Math.min(1, v.progress / v.def.target));
      const row = el('div', { class: `quest-row ${v.done ? 'done' : ''}` }, [
        el('div', { class: 'quest-title-line' }, [
          el('span', { class: 'quest-title', text: v.def.judul }),
          el('span', { class: 'quest-progress mono', text: `${fmt(Math.floor(v.progress))}/${fmt(v.def.target)}` }),
        ]),
        el('div', { class: 'quest-desc', text: v.def.deskripsi }),
        el('div', { class: 'quest-bar' }, [
          el('div', { class: 'quest-bar-fill', style: { width: `${ratio * 100}%` } }),
        ]),
        el('div', { class: 'quest-reward-line' }, [
          el('span', { class: 'quest-reward', text: `Hadiah: ${rewardText(v.def.reward)}` }),
          v.done
            ? el('button', {
                class: 'quest-claim',
                text: 'Klaim',
                on: {
                  click: () => {
                    const result = claimQuest(app.sim.world, v.def.id);
                    app.feedback(result.message, result.ok ? 'good' : 'warn');
                  },
                },
              })
            : null,
        ]),
      ]);
      body.append(row);
    }
    questRoot.replaceChildren(head, questCollapsed ? '' : body);
    questRoot.classList.toggle('has-claim', claimable > 0);
  };

  /* ---------------- Minimap ---------------- */
  const W = 176;
  const H = 128;
  const canvas = el('canvas', { id: 'minimap-canvas', attrs: { width: String(W), height: String(H) } });
  const mapRoot = el(
    'div',
    { id: 'minimap', class: 'minimap', tip: 'Peta mini: klik atau tarik untuk memindahkan kamera' },
    [canvas],
  );
  const ctx = canvas.getContext('2d')!;
  let lastDraw = 0;

  /**
   * Lapisan terrain digambar sekali ke kanvas luar layar lalu di-copy.
   * Minimap digambar ulang beberapa kali per detik; menggambar ulang 1.020
   * petak setiap kali jauh lebih mahal daripada menyalin satu gambar.
   */
  const terrainCanvas = document.createElement('canvas');
  terrainCanvas.width = W;
  terrainCanvas.height = H;
  const terrainCtx = terrainCanvas.getContext('2d')!;
  let terrainHash = 0;

  /** Hash murah seluruh terrain; berubah hanya bila peta benar-benar berubah. */
  const hashTerrain = (world: AppContext['sim']['world'], winter: boolean): number => {
    let h = 2166136261 ^ (winter ? 0x9e3779b9 : 0);
    for (let i = 0; i < world.map.tiles.length; i++) {
      const t = world.map.tiles[i];
      h ^= t.terrain.charCodeAt(0);
      h = Math.imul(h, 16777619);
      h ^= t.forest > 0 ? 1 : 0;
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  const geom = () => {
    const world = app.sim.world;
    const w = world.map.width;
    const h = world.map.height;
    const minX = -h * (TILE_W / 2) - TILE_W / 2;
    const maxX = w * (TILE_W / 2) + TILE_W / 2;
    const minY = -TILE_H / 2;
    const maxY = (w + h) * (TILE_H / 2);
    const k = Math.min((W - 8) / (maxX - minX), (H - 8) / (maxY - minY));
    const ox = (W - (maxX - minX) * k) / 2 - minX * k;
    const oy = (H - (maxY - minY) * k) / 2 - minY * k;
    return { k, ox, oy };
  };

  const toMini = (tx: number, ty: number, g: ReturnType<typeof geom>) => ({
    x: (tx - ty) * (TILE_W / 2) * g.k + g.ox,
    y: (tx + ty) * (TILE_H / 2) * g.k + g.oy,
  });

  const drawTerrain = (world: AppContext['sim']['world'], g: ReturnType<typeof geom>, winter: boolean): void => {
    const hash = hashTerrain(world, winter);
    if (hash === terrainHash) return;
    terrainHash = hash;

    const palette = winter ? WINTER_COLOR : TERRAIN_COLOR;
    terrainCtx.clearRect(0, 0, W, H);
    terrainCtx.fillStyle = 'rgba(8,10,12,0.55)';
    terrainCtx.fillRect(0, 0, W, H);
    const tw = TILE_W * g.k;
    const th = TILE_H * g.k;
    for (let y = 0; y < world.map.height; y++) {
      for (let x = 0; x < world.map.width; x++) {
        const t = world.map.tiles[y * world.map.width + x];
        const p = toMini(x, y, g);
        terrainCtx.fillStyle = palette[t.terrain];
        terrainCtx.fillRect(p.x - tw / 2, p.y - th / 2, tw + 0.6, th + 0.6);
      }
    }
  };

  const drawMinimap = (): void => {
    const world = app.sim.world;
    const g = geom();
    const winter = world.clock.day > 0 && Math.floor(((world.clock.day - 1) % 32) / 8) === 3;
    drawTerrain(world, g, winter);

    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(terrainCanvas, 0, 0);

    for (const id of world.buildingOrder) {
      const b = world.buildings[id];
      if (!b) continue;
      const def = BUILDINGS[b.defId];
      const [bw, bh] = def.size;
      const p = toMini(b.x + (bw - 1) / 2, b.y + (bh - 1) / 2, g);
      const flat = isFlatBuilding(b.defId);
      ctx.fillStyle = b.status === 'konstruksi' ? '#f7df88' : flat ? 'rgba(210,190,90,0.8)' : def.warna;
      const s = flat ? (bw + bh) * 1.6 : (bw + bh) * 1.4 + 1.5;
      ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s * 0.8);
      if (!flat) {
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.strokeRect(p.x - s / 2, p.y - s / 2, s, s * 0.8);
      }
    }
    ctx.fillStyle = '#fff';
    for (const id of world.characterOrder) {
      const c = world.characters[id];
      if (!c || !c.alive) continue;
      const p = toMini(c.pos.x, c.pos.y, g);
      ctx.fillRect(p.x - 0.5, p.y - 0.5, 1.6, 1.6);
    }
    // Bingkai tampilan kamera.
    const cam = app.renderer.camera;
    const vp = app.renderer.viewport;
    const hw = vp.width / 2 / cam.zoom;
    const hh = vp.height / 2 / cam.zoom;
    ctx.strokeStyle = '#ffd768';
    ctx.lineWidth = 1.2;
    ctx.strokeRect((cam.x - hw) * g.k + g.ox, (cam.y - hh) * g.k + g.oy, hw * 2 * g.k, hh * 2 * g.k);
  };

  const jump = (event: PointerEvent): void => {
    const rect = canvas.getBoundingClientRect();
    const g = geom();
    const mx = ((event.clientX - rect.left) / rect.width) * W;
    const my = ((event.clientY - rect.top) / rect.height) * H;
    app.renderer.camera.x = (mx - g.ox) / g.k;
    app.renderer.camera.y = (my - g.oy) / g.k;
  };
  let dragging = false;
  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    canvas.setPointerCapture(event.pointerId);
    jump(event);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (dragging) jump(event);
  });
  canvas.addEventListener('pointerup', () => {
    dragging = false;
  });

  const ui = document.getElementById('ui');
  ui?.append(questRoot, mapRoot);

  return {
    update: renderQuests,
    frame: () => {
      const now = performance.now();
      if (now - lastDraw < 120) return;
      lastDraw = now;
      drawMinimap();
    },
  };
}
