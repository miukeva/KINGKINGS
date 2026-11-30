import { BUILDINGS } from '../data/buildings';
import { TUNICS } from '../render/art';
import type { Character } from '../sim/types';
import { aliveCharacters } from '../sim/world';

import type { AppContext } from './context';
import { el, iconEl } from './dom';

export interface LeftPanel {
  root: HTMLElement;
  update(): void;
}

function activityBadgeInfo(
  world: AppContext['sim']['world'],
  c: Character,
): { text: string; tone: string; icon: 'sleep' | 'food' | 'build' | 'work' | 'walk' | 'idle' } {
  if (c.activity === 'tidur') return { text: 'Tidur', tone: 'blue', icon: 'sleep' };
  if (c.activity === 'makan') return { text: 'Makan', tone: 'gold', icon: 'food' };
  if (c.activity === 'membangun') return { text: 'Membangun', tone: 'good', icon: 'build' };
  if (c.activity === 'berjalan') return { text: c.reason || 'Berjalan', tone: 'info', icon: 'walk' };
  if (c.workplace) {
    const b = world.buildings[c.workplace];
    const name = b ? BUILDINGS[b.defId].nama : 'Bekerja';
    return { text: name, tone: 'good', icon: 'work' };
  }
  return { text: 'Pekerja Lepas', tone: 'warn', icon: 'idle' };
}

export function createLeftPanel(app: AppContext): LeftPanel {
  const listEl = el('div', { class: 'char-list' });
  const countEl = el('span', { class: 'panel-count' });

  let activeFilter: 'all' | 'work' | 'idle' | 'hungry' = 'all';

  const tab = (icon: string, label: string, active = false): HTMLButtonElement =>
    el('button', { class: `filter-tab ${active ? 'active' : ''}`, tip: label }, [
      iconEl(icon, 'filter-icon', ''),
      el('span', { class: 'filter-label', text: label }),
    ]);

  const filterTabs = el('div', { class: 'panel-filter-tabs' }, [
    tab(app.renderer.art.icons.filterAll, 'Semua', true),
    tab(app.renderer.art.icons.filterWork, 'Bekerja'),
    tab(app.renderer.art.icons.filterIdle, 'Lepas'),
    tab(app.renderer.art.icons.filterHungry, 'Lapar'),
  ]);
  filterTabs.querySelectorAll<HTMLButtonElement>('.filter-tab').forEach((node, index) => {
    const types: ('all' | 'work' | 'idle' | 'hungry')[] = ['all', 'work', 'idle', 'hungry'];
    node.addEventListener('click', () => setFilter(types[index]));
  });

  function setFilter(type: 'all' | 'work' | 'idle' | 'hungry'): void {
    activeFilter = type;
    const buttons = filterTabs.querySelectorAll<HTMLButtonElement>('.filter-tab');
    buttons.forEach((b, idx) => {
      const match =
        (idx === 0 && type === 'all') ||
        (idx === 1 && type === 'work') ||
        (idx === 2 && type === 'idle') ||
        (idx === 3 && type === 'hungry');
      b.classList.toggle('active', match);
    });
    update();
  }

  const filterInput = el('input', {
    class: 'search-input',
    attrs: { type: 'search', placeholder: 'Cari nama penduduk…', 'aria-label': 'Cari penduduk' },
  });
  filterInput.addEventListener('input', () => {
    app.ui.filter = filterInput.value;
    update();
  });

  const searchWrap = el('div', { class: 'search-wrap' }, [
    iconEl(app.renderer.art.icons.search, 'search-icon', ''),
    filterInput,
  ]);

  const root = el('aside', { id: 'left-panel', class: 'panel side-panel' }, [
    el('div', { class: 'panel-head' }, [
      el('h2', { class: 'panel-title' }, [
        iconEl(app.renderer.art.icons.population, 'panel-title-icon', ''),
        el('span', { text: 'Rakyat' }),
      ]),
      countEl,
    ]),
    filterTabs,
    searchWrap,
    listEl,
  ]);

  function update(): void {
    const world = app.sim.world;
    const query = app.ui.filter.trim().toLowerCase();
    let people = aliveCharacters(world);

    if (activeFilter === 'work') {
      people = people.filter((c) => !!c.workplace);
    } else if (activeFilter === 'idle') {
      people = people.filter((c) => !c.workplace);
    } else if (activeFilter === 'hungry') {
      people = people.filter((c) => c.needs.satiety < 40);
    }

    if (query) {
      people = people.filter((c) => c.name.toLowerCase().includes(query));
    }

    countEl.textContent = `${world.stats.population} jiwa`;

    const scroll = listEl.scrollTop;
    listEl.replaceChildren();

    if (people.length === 0) {
      listEl.append(el('div', { class: 'empty-note', text: 'Tidak ada penduduk yang cocok dengan filter.' }));
      return;
    }

    for (const c of people) {
      const selected = app.ui.selectedCharId === c.id;
      const sat = Math.round(c.satisfaction);
      const tone = sat >= 65 ? 'good' : sat >= 45 ? 'warn' : 'bad';
      const badge = activityBadgeInfo(world, c);
      const tunicColor = TUNICS[c.palette % TUNICS.length];

      const row = el(
        'div',
        {
          class: `char-row ${selected ? 'selected' : ''}`,
          on: {
            click: () => {
              app.ui.selectedCharId = c.id;
              app.ui.selectedBuildingId = null;
              app.ui.rightOpen = true;
              app.refresh();
            },
          },
        },
        [
          el(
            'div',
            {
              class: 'char-avatar',
              style: { backgroundColor: tunicColor },
              tip: `${c.name} (${c.sex === 'L' ? 'Pria' : 'Wanita'}, ${c.age} thn)`,
            },
            [el('span', { class: 'char-initial', text: c.name[0] })],
          ),
          el('div', { class: 'char-main' }, [
            el('div', { class: 'char-name-line' }, [
              iconEl(
                app.renderer.art.icons[c.sex === 'L' ? 'male' : 'female'],
                `sex-icon ${c.sex === 'L' ? 'sex-male' : 'sex-female'}`,
                c.sex === 'L' ? 'Pria' : 'Wanita',
              ),
              el('span', { class: 'char-name', text: c.name }),
              el('span', { class: 'char-age', text: `${c.age}th` }),
            ]),
            el('div', { class: `char-activity-badge tone-${badge.tone}` }, [
              iconEl(app.renderer.art.icons[badge.icon], 'act-icon', ''),
              el('span', { class: 'act-text', text: badge.text }),
            ]),
          ]),
          el('div', { class: 'char-meters' }, [
            el('div', { class: `dot tone-${tone}`, tip: `Kepuasan Hidup: ${sat}%` }),
            el('div', { class: 'meter-cell' }, [
              iconEl(app.renderer.art.icons.satiety, 'meter-icon', ''),
              el('div', { class: 'mini-bar', tip: `Kenyang: ${Math.round(c.needs.satiety)}%` }, [
                el('div', {
                  class: `mini-fill ${c.needs.satiety < 35 ? 'tone-bad' : 'tone-gold'}`,
                  style: { height: `${Math.max(4, Math.round(c.needs.satiety))}%` },
                }),
              ]),
            ]),
            el('div', { class: 'meter-cell' }, [
              iconEl(app.renderer.art.icons.energy, 'meter-icon', ''),
              el('div', { class: 'mini-bar', tip: `Energi: ${Math.round(c.needs.energy)}%` }, [
                el('div', {
                  class: `mini-fill ${c.needs.energy < 30 ? 'tone-bad' : 'tone-blue'}`,
                  style: { height: `${Math.max(4, Math.round(c.needs.energy))}%` },
                }),
              ]),
            ]),
          ]),
        ],
      );
      listEl.append(row);
    }

    listEl.scrollTop = scroll;
  }

  update();
  return { root, update };
}
