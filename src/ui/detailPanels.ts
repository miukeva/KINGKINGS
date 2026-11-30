import { BUILDINGS } from '../data/buildings';
import { RESOURCES, type ResourceId } from '../data/resources';
import { SKILLS, SKILL_IDS } from '../data/skills';
import { TRAITS } from '../data/traits';
import { TUNICS } from '../render/art';
import { NEED, satisfactionReasons, type Reason } from '../sim/characters';
import { footprintArea, footprintLabel } from '../sim/footprint';
import { assignWorker, unassignWorker } from '../sim/jobs';
import { isPresent, nearestForest } from '../sim/production';
import type { Building, Character, World } from '../sim/types';
import { aliveCharacters } from '../sim/world';

import type { AppContext } from './context';
import { bar, button, el, fmt, fmt1, iconEl, section, statRow, thumbEl, type Child } from './dom';

function moodLabel(sat: number): { label: string; tone: string } {
  if (sat >= 75) return { label: 'Sangat Bahagia', tone: 'good' };
  if (sat >= 55) return { label: 'Puas', tone: 'good' };
  if (sat >= 40) return { label: 'Gelisah', tone: 'warn' };
  return { label: 'Menderita', tone: 'bad' };
}

function chips(items: { label: string; tip: string }[]): HTMLElement {
  return el(
    'div',
    { class: 'chip-row' },
    items.map((item) => el('span', { class: 'tag', text: item.label, tip: item.tip })),
  );
}

function reasonsBlock(c: Character, comfort: number, modifiers: Reason[]): HTMLElement {
  const reasons = satisfactionReasons(c, !!c.home, comfort, modifiers);
  return el(
    'div',
    { class: 'reason-list' },
    reasons.map((reason) =>
      el('div', { class: 'reason-row' }, [
        el('span', { class: 'reason-label', text: reason.label }),
        el('span', {
          class: `reason-value ${reason.value >= 0 ? 'good' : 'bad'}`,
          text: `${reason.value >= 0 ? '+' : ''}${reason.value}`,
        }),
      ]),
    ),
  );
}

function needsBlock(app: AppContext, c: Character): HTMLElement {
  const row = (icon: string, label: string, value: number, tone: string, tip: string): HTMLElement =>
    el('div', { class: 'need-row', tip }, [
      el('div', { class: 'need-head' }, [
        el('span', { class: 'need-label' }, [iconEl(icon, 'need-icon', ''), el('span', { text: label })]),
        el('span', { class: 'need-value', text: `${Math.round(value)}%` }),
      ]),
      bar(value, 100, tone),
    ]);
  return el('div', { class: 'need-block' }, [
    row(
      app.renderer.art.icons.satiety,
      'Kenyang',
      c.needs.satiety,
      c.needs.satiety < 35 ? 'bad' : 'gold',
      `Turun ${NEED.satietyDecay}/jam. Di bawah 35% penduduk mencari makan dari lumbung atau toko roti.`,
    ),
    row(
      app.renderer.art.icons.energy,
      'Energi',
      c.needs.energy,
      c.needs.energy < 30 ? 'bad' : 'blue',
      'Turun saat beraktivitas dan bekerja, pulih kembali saat tidur.',
    ),
    row(
      app.renderer.art.icons.health,
      'Kesehatan',
      c.health,
      c.health < 60 ? 'bad' : 'good',
      'Turun drastis jika mengalami kelaparan ekstrem. Pulih saat kenyang.',
    ),
    row(
      app.renderer.art.icons.loyalty,
      'Loyalitas',
      c.loyalty,
      c.loyalty < 40 ? 'bad' : 'good',
      'Diperbarui harian mengikuti kepuasan hidup dan sifat karakter.',
    ),
  ]);
}

export function renderCharacterDetail(app: AppContext, c: Character): HTMLElement {
  const world = app.sim.world;
  const workplace = c.workplace ? world.buildings[c.workplace] : null;
  const home = c.home ? world.buildings[c.home] : null;
  const children: Child[] = [];

  const tunicColor = TUNICS[c.palette % TUNICS.length];
  const mood = moodLabel(c.satisfaction);

  children.push(
    el('div', { class: 'detail-hero-card' }, [
      el(
        'div',
        {
          class: 'hero-avatar',
          style: { backgroundColor: tunicColor },
        },
        [el('span', { class: 'hero-initial', text: c.name[0] })],
      ),
      el('div', { class: 'hero-meta' }, [
        el('div', { class: 'hero-name-line' }, [
          el('h2', { class: 'detail-title', text: c.name }),
          button(
            '',
            () => {
              app.ui.selectedCharId = null;
              app.refresh();
            },
            { class: 'close-btn', icon: app.renderer.art.icons.close, tip: 'Tutup panel' },
          ),
        ]),
        el('div', { class: 'detail-sub' }, [
          iconEl(
            app.renderer.art.icons[c.sex === 'L' ? 'male' : 'female'],
            `sex-icon ${c.sex === 'L' ? 'sex-male' : 'sex-female'}`,
            c.sex === 'L' ? 'Laki-laki' : 'Perempuan',
          ),
          el('span', {
            text: `${c.age} Tahun · ${c.sex === 'L' ? 'Laki-laki' : 'Perempuan'} · ${workplace ? BUILDINGS[workplace.defId].nama : 'Rakyat Bebas'}`,
          }),
        ]),
        el('div', { class: `hero-mood-badge tone-${mood.tone}` }, [
          iconEl(
            app.renderer.art.icons[mood.tone === 'good' ? 'good' : mood.tone === 'warn' ? 'warn' : 'bad'],
            'mood-icon',
            '',
          ),
          el('span', { text: mood.label }),
        ]),
      ]),
    ]),
  );

  const activityIcon =
    c.activity === 'tidur'
      ? app.renderer.art.icons.sleep
      : c.activity === 'makan'
        ? app.renderer.art.icons.food
        : c.activity === 'membangun'
          ? app.renderer.art.icons.build
          : c.activity === 'berjalan'
            ? app.renderer.art.icons.walk
            : c.activity === 'bekerja'
              ? app.renderer.art.icons.work
              : app.renderer.art.icons.idle;

  children.push(
    section(
      'Aktivitas Saat Ini',
      [
        el('div', { class: 'activity-line' }, [
          el(
            'span',
            {
              class: `activity-badge tone-${c.activity === 'tidur' ? 'blue' : c.activity === 'makan' ? 'gold' : 'good'}`,
            },
            [iconEl(activityIcon, 'act-icon', ''), el('span', { text: c.activity.toUpperCase() })],
          ),
          el('span', { class: 'activity-reason-text', text: c.reason }),
        ]),
      ],
      undefined,
      activityIcon,
    ),
  );

  children.push(section('Kebutuhan Pokok', [needsBlock(app, c)], undefined, app.renderer.art.icons.satiety));

  children.push(
    section(
      'Tingkat Kepuasan',
      [
        el('div', { class: 'need-row' }, [
          el('div', { class: 'need-head' }, [
            el('span', { class: 'need-label', text: 'Skor Kepuasan Total' }),
            el('span', { class: 'need-value highlight', text: `${Math.round(c.satisfaction)}%` }),
          ]),
          bar(c.satisfaction, 100, c.satisfaction >= 65 ? 'good' : c.satisfaction >= 45 ? 'warn' : 'bad'),
        ]),
        reasonsBlock(c, world.stats.comfort, world.stats.modifiers),
      ],
      'Faktor kepuasan dipengaruhi tempat tinggal, kecukupan pangan, pekerjaan, dan istirahat.',
      app.renderer.art.icons.satisfaction,
    ),
  );

  children.push(
    section(
      'Sifat Alami',
      [
        chips(
          c.traits.map((id) => ({
            label: TRAITS[id].nama,
            tip: `${TRAITS[id].nama}: ${TRAITS[id].deskripsi}`,
          })),
        ),
      ],
      'Sifat menentukan efisiensi kerja, laju belajar, dan watak karakter.',
      app.renderer.art.icons.loyalty,
    ),
  );

  const skillRows = SKILL_IDS.map((id) => {
    const level = c.skills[id];
    const needed = 24 + level * 6;
    const progress = level >= 10 ? 100 : Math.min(100, (c.workedHours[id] / needed) * 100);
    return el('div', { class: 'skill-row', tip: `${SKILLS[id].nama}: ${SKILLS[id].deskripsi}` }, [
      el('span', { class: 'skill-name' }, [
        iconEl(app.renderer.art.icons[id], 'skill-icon', ''),
        el('span', { text: SKILLS[id].nama }),
      ]),
      el('span', { class: 'skill-level', text: `Tingkat ${level}${level >= 10 ? ' (Maks)' : ''}` }),
      el('div', { class: 'skill-progress' }, [bar(progress, 100, 'gold')]),
    ]);
  });
  children.push(section('Keahlian & Kemampuan', skillRows, undefined, app.renderer.art.icons.work));

  const workChildren: Child[] = [];
  if (workplace) {
    workChildren.push(
      el('div', { class: 'assign-card' }, [
        el('div', { class: 'assign-info' }, [
          el('div', { class: 'assign-name' }, [
            thumbEl(app.renderer.art.buildingIcons[workplace.defId], 'row-thumb', BUILDINGS[workplace.defId].nama),
            el('span', { text: BUILDINGS[workplace.defId].nama }),
          ]),
          el('div', { class: 'muted', text: `Pekerjaan tetap di (${workplace.x}, ${workplace.y})` }),
        ]),
        button(
          'Lepaskan Jabatan',
          () => {
            unassignWorker(world, c);
            app.feedback(`${c.name} telah dilepas dari ${BUILDINGS[workplace.defId].nama}.`, 'info');
            app.refresh();
          },
          { class: 'small danger' },
        ),
      ]),
    );
  } else {
    const slots: { b: Building; label: string }[] = [];
    for (const id of world.buildingOrder) {
      const b = world.buildings[id];
      if (!b || b.status !== 'aktif') continue;
      const def = BUILDINGS[b.defId];
      if (def.workers === 0) continue;
      if (b.workers.length >= def.workers) continue;
      slots.push({ b, label: def.nama });
    }
    if (slots.length === 0) {
      workChildren.push(el('div', { class: 'empty-note', text: 'Tidak ada lowongan pekerjaan saat ini.' }));
    } else {
      workChildren.push(el('div', { class: 'sub-title', text: 'Tugaskan ke lowongan yang tersedia:' }));
      for (const slot of slots.slice(0, 6)) {
        workChildren.push(
          el('div', { class: 'assign-row' }, [
            el('span', { class: 'assign-name' }, [
              thumbEl(app.renderer.art.buildingIcons[slot.b.defId], 'row-thumb', slot.label),
              el('span', { text: slot.label }),
            ]),
            button(
              'Tugaskan',
              () => {
                const result = assignWorker(world, c.id, slot.b.id);
                app.feedback(result.message, result.ok ? 'good' : 'warn');
                app.refresh();
              },
              { class: 'small royal' },
            ),
          ]),
        );
      }
    }
  }
  children.push(section('Pekerjaan', workChildren, undefined, app.renderer.art.icons.worker));

  children.push(
    section(
      'Kediaman',
      [
        el('div', { class: 'assign-row' }, [
          home
            ? el('span', { class: 'assign-name' }, [
                thumbEl(app.renderer.art.buildingIcons[home.defId], 'row-thumb', BUILDINGS[home.defId].nama),
                el('span', { text: BUILDINGS[home.defId].nama }),
              ])
            : el('span', { class: 'bad-text' }, [
                iconEl(app.renderer.art.icons.alert, 'inline-icon', ''),
                el('span', { text: 'Tidak punya rumah (tidur di tanah)' }),
              ]),
          el('span', { class: 'muted mono', text: home ? `(${home.x}, ${home.y})` : '-' }),
        ]),
      ],
      undefined,
      app.renderer.art.icons.housing,
    ),
  );

  return el('div', { class: 'detail' }, children);
}

function productionStatus(world: World, b: Building): { text: string; tone: 'good' | 'warn' | 'bad' } {
  const def = BUILDINGS[b.defId];
  const recipe = def.recipe;
  if (!recipe) return { text: 'Bangunan ini tidak memproduksi komoditas.', tone: 'warn' };
  if (b.status !== 'aktif') return { text: 'Sedang dalam tahap konstruksi.', tone: 'warn' };
  const hour = world.clock.hourOfDay;
  if (hour < 6 || hour >= 18) return { text: 'Di luar jam operasional kerja (06:00–18:00).', tone: 'warn' };
  if (b.workers.length === 0) return { text: 'Belum ada pekerja yang ditugaskan ke bangunan.', tone: 'bad' };
  const present = b.workers.filter((id) => {
    const c = world.characters[id];
    return c && c.alive && c.activity === 'bekerja' && isPresent(c, b);
  }).length;
  if (present === 0) return { text: 'Pekerja sedang dalam perjalanan menuju lokasi.', tone: 'warn' };

  const inputs = recipe.inputs ?? {};
  for (const [res, qty] of Object.entries(inputs) as [keyof typeof inputs, number][]) {
    if (world.stock[res] < qty) {
      return { text: `Bahan baku habis: membutuhkan ${qty} ${res} per siklus.`, tone: 'bad' };
    }
  }
  if (recipe.requiresForest && !nearestForest(world, b.x, b.y, 2)) {
    return { text: 'Tidak ada tegakan hutan dalam jangkauan 2 tile.', tone: 'bad' };
  }
  if (world.stats.storageUsed >= world.stats.storageCapacity - 0.5) {
    return { text: 'Lumbung penuh! Hasil produksi tidak dapat disimpan.', tone: 'bad' };
  }
  return { text: `Berproduksi lancar (${present} pekerja hadir di lokasi).`, tone: 'good' };
}

export function renderBuildingDetail(app: AppContext, b: Building): HTMLElement {
  const world = app.sim.world;
  const def = BUILDINGS[b.defId];
  const children: Child[] = [];

  children.push(
    el('div', { class: 'detail-hero-card' }, [
      el('div', { class: 'hero-icon-box' }, [thumbEl(app.renderer.art.buildingIcons[def.id], 'hero-thumb', def.nama)]),
      el('div', { class: 'hero-meta' }, [
        el('div', { class: 'hero-name-line' }, [
          el('h2', { class: 'detail-title', text: def.nama }),
          button(
            '',
            () => {
              app.ui.selectedBuildingId = null;
              app.refresh();
            },
            { class: 'close-btn', icon: app.renderer.art.icons.close, tip: 'Tutup panel' },
          ),
        ]),
        el('div', {
          class: 'detail-sub',
          text: `Koordinat (${b.x}, ${b.y}) · Lahan ${footprintLabel(b.defId)} · ${b.status === 'aktif' ? 'Aktif Beroperasi' : 'Sedang Dibangun'}`,
        }),
      ]),
    ]),
  );

  children.push(el('p', { class: 'detail-desc', text: def.deskripsi }));
  if (def.trade && b.status === 'aktif') {
    children.push(
      button(
        'Buka perdagangan',
        () => {
          app.ui.modal = 'trade';
          app.refresh();
        },
        { class: 'primary', icon: app.renderer.art.extra.coinbag },
      ),
    );
  }

  children.push(
    section(
      'Lahan Bangunan',
      [
        statRow(
          'Luas Lahan',
          `${footprintLabel(b.defId)} petak (${footprintArea(b.defId)} tile)`,
          undefined,
          app.renderer.art.icons.build,
        ),
        statRow('Petak Jangkar', `(${b.x}, ${b.y})`, undefined, app.renderer.art.icons.map),
      ],
      'Bangunan besar menempati beberapa petak sekaligus dan tidak dapat dibangun menimpa bangunan lain.',
      app.renderer.art.icons.housing,
    ),
  );

  if (b.status === 'konstruksi') {
    const ratio = 1 - b.buildWorkLeft / Math.max(1, b.buildWorkTotal);
    const builders = aliveCharacters(world).filter(
      (c) => c.activity === 'membangun' && Math.abs(c.pos.x - b.x) + Math.abs(c.pos.y - b.y) <= 2.5,
    );
    children.push(
      section(
        'Progres Pembangunan',
        [
          el('div', { class: 'progress-wrap' }, [
            bar(ratio * 100, 100, 'gold'),
            el('span', { class: 'highlight mono', text: `${Math.round(ratio * 100)}%` }),
          ]),
          statRow('Sisa Jam-Kerja', fmt1(b.buildWorkLeft), undefined, app.renderer.art.icons.time),
          statRow('Tukang di Lokasi', `${builders.length} orang`, undefined, app.renderer.art.icons.worker),
          builders.length === 0
            ? el('div', {
                class: 'hint warn',
                text: 'Memerlukan tukang di lokasi. Lepaskan satu pekerja dari pekerjaan tetap agar dapat membangun.',
              })
            : null,
        ],
        undefined,
        app.renderer.art.icons.build,
      ),
    );
  }

  if (def.recipe) {
    const recipe = def.recipe;
    const status = productionStatus(world, b);
    const side = (entries: [ResourceId, number][]): HTMLElement =>
      el('span', { class: 'recipe-side' }, [
        ...entries.flatMap(([res, qty], index) => [
          index > 0 ? el('span', { class: 'recipe-plus', text: '+' }) : null,
          iconEl(app.renderer.art.icons[res], 'recipe-icon', RESOURCES[res].nama),
          el('span', { class: 'recipe-qty', text: String(qty) }),
        ]),
        entries.length === 0 ? el('span', { class: 'muted', text: 'Tanpa bahan' }) : null,
      ]);

    children.push(
      section(
        'Alur Produksi',
        [
          el('div', { class: 'recipe-badge' }, [
            el('span', { class: 'recipe-in' }, [side(Object.entries(recipe.inputs ?? {}) as [ResourceId, number][])]),
            el('span', { class: 'recipe-arrow' }, [iconEl(app.renderer.art.icons.arrowRight, 'recipe-arrow-icon', '')]),
            el('span', { class: 'recipe-out' }, [side(Object.entries(recipe.outputs) as [ResourceId, number][])]),
          ]),
          el('div', {
            class: 'muted text-sm',
            text: `${fmt1(recipe.perWorkerHour)} siklus/jam per pekerja · Keahlian ${SKILLS[recipe.skill].nama}`,
          }),
          el('div', { class: 'progress-wrap' }, [
            bar(b.progress * 100, 100, 'good'),
            el('span', { class: 'muted mono', text: `${Math.round(b.progress * 100)}%` }),
          ]),
          el('div', { class: `status-banner tone-${status.tone}`, text: status.text }),
        ],
        undefined,
        app.renderer.art.icons[recipe.skill],
      ),
    );
  }

  if (def.workers > 0) {
    const workerRows: Child[] = [];
    for (let i = 0; i < def.workers; i++) {
      const id = b.workers[i];
      const c = id ? world.characters[id] : null;
      if (c && c.alive) {
        const skill = def.recipe?.skill;
        workerRows.push(
          el('div', { class: 'assign-card' }, [
            el('div', {}, [
              el('div', { class: 'assign-name', text: c.name }),
              el('div', {
                class: 'muted text-xs',
                text: `${skill ? `${SKILLS[skill].nama} Tk.${c.skills[skill]}` : 'Pekerja'} · Kepuasan ${Math.round(c.satisfaction)}%`,
              }),
            ]),
            button(
              'Lepaskan',
              () => {
                unassignWorker(world, c);
                app.feedback(`${c.name} dilepas dari ${def.nama}.`, 'info');
                app.refresh();
              },
              { class: 'small danger' },
            ),
          ]),
        );
      } else {
        workerRows.push(el('div', { class: 'slot-empty', text: 'Slot pekerja kosong' }));
      }
    }

    const skill = def.recipe?.skill;
    const candidates = aliveCharacters(world)
      .filter((c) => !c.workplace)
      .sort((a, c) => (skill ? c.skills[skill] - a.skills[skill] : 0))
      .slice(0, 6);
    if (b.workers.length < def.workers && candidates.length > 0) {
      workerRows.push(el('div', { class: 'sub-title', text: 'Tugaskan dari rakyat yang belum bekerja:' }));
      for (const c of candidates) {
        workerRows.push(
          el('div', { class: 'assign-row' }, [
            el('span', {
              class: 'assign-name',
              text: `${c.name} (${skill ? `${SKILLS[skill].nama} Tk.${c.skills[skill]}` : 'Rakyat'})`,
            }),
            button(
              'Tugaskan',
              () => {
                const result = assignWorker(world, c.id, b.id);
                app.feedback(result.message, result.ok ? 'good' : 'warn');
                app.refresh();
              },
              { class: 'small royal' },
            ),
          ]),
        );
      }
    }
    children.push(
      section(
        'Pekerja Bangunan',
        workerRows,
        `Terisi: ${b.workers.length}/${def.workers} pekerja`,
        app.renderer.art.icons.worker,
      ),
    );
  }

  if (def.beds) {
    const occupants = aliveCharacters(world).filter((c) => c.home === b.id);
    children.push(
      section(
        'Penghuni Rumah',
        [
          statRow(
            'Kapasitas Kasur',
            `${occupants.length} dari ${def.beds} kasur terisi`,
            undefined,
            app.renderer.art.icons.bed,
          ),
          ...occupants.map((c) =>
            el('div', { class: 'assign-row' }, [
              el('span', { class: 'assign-name' }, [
                iconEl(app.renderer.art.icons[c.sex === 'L' ? 'male' : 'female'], 'row-sex-icon', ''),
                el('span', { text: c.name }),
              ]),
            ]),
          ),
        ],
        undefined,
        app.renderer.art.icons.bed,
      ),
    );
  }

  if (def.storage) {
    children.push(
      section(
        'Kapasitas Lumbung',
        [statRow('Ruang Tambahan', `+${fmt(def.storage)} unit simpanan`, undefined, app.renderer.art.icons.storage)],
        undefined,
        app.renderer.art.icons.storage,
      ),
    );
  }

  return el('div', { class: 'detail' }, children);
}
