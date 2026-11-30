import {
  BUILDINGS,
  BUILDING_CATEGORIES,
  BUILDING_HOTKEYS,
  BUILDING_IDS,
  type BuildingCategory,
  type BuildingId,
} from '../data/buildings';
import { canAfford } from '../sim/economy';
import { footprintLabel } from '../sim/footprint';

import type { AppContext } from './context';
import { button, el, fmt, iconEl, thumbEl } from './dom';

export interface BuildBar {
  root: HTMLElement;
  update(): void;
}

const CATEGORY_ICON: Record<BuildingCategory, 'housing' | 'pangan' | 'industri' | 'penyimpanan' | 'sipil' | 'road'> = {
  hunian: 'housing',
  pangan: 'pangan',
  industri: 'industri',
  penyimpanan: 'penyimpanan',
  sipil: 'sipil',
  infrastruktur: 'road',
};

function costPills(app: AppContext, id: BuildingId): HTMLElement {
  const container = el('div', { class: 'build-cost-pills' });
  for (const [res, qty] of Object.entries(BUILDINGS[id].biaya)) {
    const iconUrl = app.renderer.art.icons[res as keyof typeof app.renderer.art.icons];
    container.append(
      el('span', { class: 'cost-chip' }, [
        iconEl(iconUrl, 'cost-chip-icon', ''),
        el('span', { class: 'cost-chip-qty', text: String(qty) }),
      ]),
    );
  }
  const coins = BUILDINGS[id].biayaUang;
  if (coins > 0) {
    container.append(
      el('span', { class: 'cost-chip cost-coin' }, [
        iconEl(app.renderer.art.icons.money, 'cost-chip-icon', ''),
        el('span', { class: 'cost-chip-qty', text: String(coins) }),
      ]),
    );
  }
  return container;
}

function workerText(id: BuildingId): string {
  const def = BUILDINGS[id];
  if (def.road) return 'Langsung jadi';
  if (def.workers > 0) return `${def.workers} pekerja`;
  if (def.storage) return `+${fmt(def.storage)} simpan`;
  if (def.beds) return `${def.beds} kasur`;
  if (def.comfort) return `+${def.comfort} kenyamanan`;
  return 'Tanpa pekerja';
}

export function createBuildBar(app: AppContext): BuildBar {
  const itemsEl = el('div', { class: 'build-items' });
  const tabsEl = el('div', { class: 'build-cat-tabs' });
  const hintEl = el('div', { class: 'build-hint' });
  const buttons = new Map<BuildingId, HTMLButtonElement>();
  const tabs = new Map<BuildingCategory, HTMLButtonElement>();
  const counts = new Map<BuildingCategory, HTMLElement>();

  let activeCategory: BuildingCategory = 'hunian';

  const searchInput = el('input', {
    class: 'search-input build-search-input',
    attrs: { type: 'search', placeholder: 'Cari bangunan…', 'aria-label': 'Cari bangunan' },
  });

  const selectBuilding = (id: BuildingId): void => {
    const def = BUILDINGS[id];
    if (app.ui.placeDef === id) {
      app.ui.placeDef = null;
      app.ui.placeReason = '';
    } else {
      app.ui.placeDef = id;
      app.ui.placeReason = def.road
        ? 'Klik tile rumput atau tanah untuk membangun jalan. Bisa berulang di beberapa tile. ESC batal.'
        : `Klik petak tanah kosong (${footprintLabel(id)} petak) untuk membangun ${def.nama}. ESC untuk batal.`;
      app.ui.selectedBuildingId = null;
      app.ui.selectedCharId = null;
      app.ui.tool = null;
      app.ui.moveBuildingId = null;
      app.ui.toolReason = '';
    }
    app.refresh();
  };

  for (const category of BUILDING_CATEGORIES) {
    const count = el('span', { class: 'build-cat-count', text: '0' });
    counts.set(category.id, count);
    const tab = el(
      'button',
      {
        class: `build-cat-tab cat-${category.id}`,
        tip: category.deskripsi,
        on: {
          click: () => {
            activeCategory = category.id;
            update();
          },
        },
      },
      [
        iconEl(app.renderer.art.icons[CATEGORY_ICON[category.id]], 'build-cat-icon', ''),
        el('span', { class: 'build-cat-name', text: category.nama }),
        count,
      ],
    );
    tabs.set(category.id, tab);
    tabsEl.append(tab);
  }

  for (const id of BUILDING_IDS) {
    const def = BUILDINGS[id];
    const hotkey = BUILDING_HOTKEYS[BUILDING_IDS.indexOf(id)];
    const node = el(
      'button',
      {
        class: `build-btn cat-${def.category}`,
        tip: `${def.nama} [Tekan ${hotkey}]\n${def.deskripsi}\n\nLuas lahan: ${footprintLabel(id)} petak\n${
          def.road ? 'Waktu bangun: langsung jadi' : `Waktu bangun: ${def.buildHours} jam-kerja`
        }`,
        on: { click: () => selectBuilding(id) },
      },
      [
        el('div', { class: 'build-btn-top' }, [
          el('span', { class: 'build-thumb-box' }, [
            thumbEl(app.renderer.art.buildingIcons[id], 'build-thumb', def.nama),
          ]),
          el('span', { class: 'build-btn-title' }, [
            el('span', { class: 'build-name', text: def.nama }),
            el('span', { class: 'build-hotkey', text: `[${hotkey}]` }),
          ]),
        ]),
        costPills(app, id),
        el('span', { class: 'build-workers' }, [
          el('span', { class: 'build-worker-text', text: workerText(id) }),
          el('span', { class: 'build-footprint', text: `${footprintLabel(id)} petak` }),
        ]),
      ],
    );
    buttons.set(id, node);
    itemsEl.append(node);
  }

  const closeBtn = button(
    '',
    () => {
      app.ui.showBuildBar = false;
      app.ui.placeDef = null;
      app.ui.placeReason = '';
      app.refresh();
    },
    { class: 'close-btn build-close-btn', tip: 'Tutup bilah bangun (Esc)', icon: app.renderer.art.icons.close },
  );

  const searchWrap = el('div', { class: 'search-wrap build-search' }, [
    iconEl(app.renderer.art.icons.search, 'search-icon', ''),
    searchInput,
  ]);

  const root = el('div', { id: 'build-bar', class: 'panel build-bar' }, [
    el('div', { class: 'build-head' }, [
      el('div', { class: 'build-header-badge' }, [
        iconEl(app.renderer.art.icons.build, 'build-header-icon', ''),
        el('span', { class: 'build-label', text: 'Konstruksi' }),
      ]),
      tabsEl,
      searchWrap,
      closeBtn,
    ]),
    itemsEl,
    hintEl,
  ]);

  function update(): void {
    const world = app.sim.world;
    const isVisible = app.ui.showBuildBar;
    root.classList.toggle('hidden', !isVisible);
    document.body.classList.toggle('build-open', isVisible);

    if (!isVisible) return;

    const query = searchInput.value.trim().toLowerCase();

    for (const [category, tab] of tabs) {
      let matched = 0;
      for (const id of BUILDING_IDS) {
        if (BUILDINGS[id].category !== category) continue;
        const node = buttons.get(id);
        if (!node) continue;
        const active = category === activeCategory;
        const matchQuery = query === '' || BUILDINGS[id].nama.toLowerCase().includes(query);
        node.classList.toggle('filtered-out', !active || !matchQuery);
        node.classList.toggle('active', id === app.ui.placeDef);
        if (matchQuery) matched++;
      }
      const count = counts.get(category);
      if (count) count.textContent = String(matched);
      tab.classList.toggle('active', category === activeCategory);
    }

    for (const id of BUILDING_IDS) {
      const def = BUILDINGS[id];
      const node = buttons.get(id);
      if (!node) continue;
      node.classList.toggle('unaffordable', !canAfford(world, def.biaya) || world.money < def.biayaUang);
    }

    if (app.ui.placeDef) {
      hintEl.textContent =
        app.ui.placeReason || `Menempatkan ${BUILDINGS[app.ui.placeDef].nama} — klik tile kosong di peta. ESC batal.`;
      hintEl.classList.add('visible');
    } else {
      hintEl.textContent = '';
      hintEl.classList.remove('visible');
    }
  }

  searchInput.addEventListener('input', update);

  update();
  return { root, update };
}
