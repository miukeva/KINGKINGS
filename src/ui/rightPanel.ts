import { BUILDINGS } from '../data/buildings';
import { RESOURCES, RESOURCE_IDS } from '../data/resources';
import { satisfactionReasons } from '../sim/characters';
import { dailyTaxIncome, TAX_POLICIES } from '../sim/economy';
import { daysUntilSeason, dayInSeason, DAYS_PER_SEASON, seasonOf, weatherOf, WEATHER_LABEL } from '../sim/seasons';
import type { World } from '../sim/types';
import { aliveCharacters } from '../sim/world';

import type { AppContext } from './context';
import { renderBuildingDetail, renderCharacterDetail } from './detailPanels';
import { bar, el, fmt, fmt1, iconEl, section, statRow, thumbEl, type Child } from './dom';

export interface RightPanel {
  root: HTMLElement;
  update(): void;
}

function reasonSummary(world: World): { label: string; avg: number; count: number }[] {
  const map = new Map<string, { sum: number; count: number }>();
  for (const c of aliveCharacters(world)) {
    for (const reason of satisfactionReasons(c, !!c.home, world.stats.comfort, world.stats.modifiers)) {
      if (reason.value === 0) continue;
      const entry = map.get(reason.label) ?? { sum: 0, count: 0 };
      entry.sum += reason.value;
      entry.count += 1;
      map.set(reason.label, entry);
    }
  }
  return [...map.entries()]
    .map(([label, entry]) => ({ label, avg: entry.sum / entry.count, count: entry.count }))
    .sort((a, b) => a.avg - b.avg);
}

function tips(world: World): string[] {
  const out: string[] = [];
  const construction = Object.values(world.buildings).filter((b) => b.status === 'konstruksi');
  if (world.stats.idle === 0 && construction.length > 0) {
    out.push(
      'Semua penduduk memiliki pekerjaan tetap. Lepaskan minimal satu pekerja agar pembangunan gedung berjalan.',
    );
  }
  if (world.stats.homeless > 0) {
    out.push(
      `Sebanyak ${world.stats.homeless} penduduk belum punya rumah dan tidur di tanah. Bangun rumah baru untuk menaikkan kepuasan.`,
    );
  }
  if (world.stats.foodDays < 3) {
    out.push('Cadangan pangan menipis. Tambah ladang gandum, kincir gilingan, atau toko roti, lalu tugaskan pekerja.');
  }
  if (world.stats.storageUsed > world.stats.storageCapacity * 0.9) {
    out.push('Gudang hampir penuh. Bangun gudang penyimpanan baru agar hasil panen tidak terbuang sia-sia.');
  }
  if (world.money < 25) {
    out.push(
      'Kas kerajaan menipis. Pajak harian bergantung pada jumlah penduduk dan kepuasan mereka; bangun hunian dan fasilitas umum untuk menaikkan pendapatan.',
    );
  }
  if (out.length === 0) {
    out.push(
      'Kondisi permukiman stabil dan seimbang. Perhatikan panel bangunan untuk memantau kelancaran alur produksi.',
    );
  }
  return out;
}

function overview(app: AppContext): HTMLElement {
  const world = app.sim.world;
  const stats = world.stats;
  const children: Child[] = [];

  children.push(
    el('div', { class: 'detail-hero-card' }, [
      el('div', { class: 'hero-icon-box' }, [iconEl(app.renderer.art.icons.crown, 'hero-icon', 'Kerajaan')]),
      el('div', { class: 'hero-meta' }, [
        el('h2', { class: 'detail-title', text: 'Ringkasan Kerajaan' }),
        el('div', { class: 'detail-sub', text: `Buku Besar Permukiman · ${world.clock.format()}` }),
      ]),
    ]),
  );

  const season = seasonOf(world);
  const weather = weatherOf(world);
  const untilWinter = daysUntilSeason(world.clock.day, 'dingin');
  const effectRows = world.effects
    .filter((e) => e.untilDay >= world.clock.day)
    .map((e) =>
      el('div', { class: 'reason-row' }, [
        el('span', { class: 'reason-label', text: `${e.label} (sampai hari ${e.untilDay})` }),
        el('span', {
          class: `reason-value ${(e.mood ?? 0) >= 0 && (e.farmMul ?? 1) >= 1 ? 'good' : 'bad'}`,
          text: e.mood ? `${e.mood > 0 ? '+' : ''}${e.mood}` : e.farmMul ? `ladang ×${e.farmMul}` : '',
        }),
      ]),
    );
  children.push(
    section(
      'Musim & Cuaca',
      [
        el('div', { class: 'season-card' }, [
          iconEl(app.renderer.art.extra[season.id], 'season-card-icon', ''),
          el('div', {}, [
            el('div', {
              class: 'season-card-name',
              text: `${season.nama} · hari ${dayInSeason(world.clock.day)}/${DAYS_PER_SEASON}`,
            }),
            el('div', { class: 'muted text-sm', text: season.deskripsi }),
          ]),
        ]),
        statRow('Cuaca hari ini', WEATHER_LABEL[weather]),
        statRow('Hasil ladang', `×${season.farmMul}`, 'Pengali dasar musim. Hujan +10%.'),
        statRow('Musim dingin dalam', untilWinter === 0 ? 'sedang berlangsung' : `${untilWinter} hari`),
        ...effectRows,
      ],
      'Musim berganti tiap 8 hari. Siapkan pangan dan kayu bakar sebelum dingin.',
      app.renderer.art.extra[season.id],
    ),
  );

  children.push(
    section(
      'Kebijakan Pajak',
      [
        el(
          'div',
          { class: 'policy-seg' },
          TAX_POLICIES.map((policy, index) =>
            el('button', {
              class: `policy-btn ${world.taxRate === index ? 'active' : ''}`,
              tip: policy.deskripsi,
              text: policy.nama,
              on: {
                click: () => {
                  world.taxRate = index as 0 | 1 | 2;
                  app.refresh();
                },
              },
            }),
          ),
        ),
        el('div', { class: 'muted text-sm', text: TAX_POLICIES[world.taxRate].deskripsi }),
      ],
      'Pendapatan lebih besar dibayar dengan kepuasan rakyat.',
      app.renderer.art.icons.money,
    ),
  );

  children.push(
    section(
      'Kondisi Kerajaan',
      [
        statRow('Penduduk hidup', fmt(stats.population), undefined, app.renderer.art.icons.population),
        statRow('Bekerja tetap', fmt(stats.employed), undefined, app.renderer.art.icons.work),
        statRow(
          'Pekerja lepas',
          fmt(stats.idle),
          'Penduduk tanpa pekerjaan tetap. Mereka otomatis membantu proyek pembangunan konstruksi.',
          app.renderer.art.icons.idle,
        ),
        statRow('Belum punya rumah', fmt(stats.homeless), undefined, app.renderer.art.icons.housing),
        statRow(
          'Kelaparan',
          fmt(stats.hungry),
          'Penduduk dengan tingkat kenyang di bawah 30%.',
          app.renderer.art.icons.alert,
        ),
        statRow('Pangan tersisa', `${fmt1(stats.foodDays)} hari`, undefined, app.renderer.art.icons.food),
        el('div', { class: 'progress-wrap' }, [
          bar(
            stats.avgSatisfaction,
            100,
            stats.avgSatisfaction >= 65 ? 'good' : stats.avgSatisfaction >= 45 ? 'warn' : 'bad',
          ),
          el('span', { class: 'highlight mono', text: `${Math.round(stats.avgSatisfaction)}% kepuasan rata-rata` }),
        ]),
      ],
      undefined,
      app.renderer.art.icons.crown,
    ),
  );

  children.push(
    section(
      'Kas & Pajak',
      [
        statRow(
          'Kas kerajaan',
          `${fmt(world.money)} koin`,
          'Uang dipakai untuk biaya pembangunan di samping sumber daya.',
          app.renderer.art.icons.money,
        ),
        statRow(
          'Pajak terakhir',
          `${fmt(stats.taxIncome)} koin`,
          'Pajak ditarik otomatis setiap pergantian hari.',
          app.renderer.art.icons.economy,
        ),
        statRow(
          'Perkiraan pajak besok',
          `${fmt(dailyTaxIncome(world))} koin`,
          'Pendapatan pajak = jumlah penduduk × kepuasan rata-rata × bonus fasilitas umum.',
          app.renderer.art.icons.money,
        ),
        statRow(
          'Pembayar pajak',
          `${fmt(stats.population)} jiwa`,
          'Semakin banyak penduduk yang puas, semakin besar kas yang masuk.',
          app.renderer.art.icons.population,
        ),
      ],
      'Kas kerajaan diisi dari pajak harian. Penduduk yang puas membayar lebih banyak.',
      app.renderer.art.icons.money,
    ),
  );

  const reasons = reasonSummary(world);
  children.push(
    section(
      'Faktor Kepuasan Hidup',
      reasons.length === 0
        ? [el('div', { class: 'empty-note', text: 'Belum ada data kepuasan terkumpul.' })]
        : reasons.slice(0, 6).map((reason) =>
            el('div', { class: 'reason-row' }, [
              el('span', { class: 'reason-label', text: `${reason.label} (${reason.count} jiwa)` }),
              el('span', {
                class: `reason-value ${reason.avg >= 0 ? 'good' : 'bad'}`,
                text: `${reason.avg >= 0 ? '+' : ''}${reason.avg.toFixed(1)}`,
              }),
            ]),
          ),
      'Pengaruh rata-rata faktor lingkungan terhadap kebahagiaan rakyat.',
      app.renderer.art.icons.satisfaction,
    ),
  );

  const flowRows = RESOURCE_IDS.map((id) => {
    const flow = world.lastDayFlows[id];
    const iconUrl = app.renderer.art.icons[id];
    return el('div', { class: 'flow-row' }, [
      el('div', { class: 'flow-name-cell' }, [
        iconUrl ? el('img', { class: 'flow-icon', attrs: { src: iconUrl, alt: '' } }) : null,
        el('span', { class: 'flow-name', text: RESOURCES[id].nama }),
      ]),
      el('span', { class: 'flow-plus', text: `+${fmt1(flow.produced)}` }),
      el('span', { class: 'flow-minus', text: `−${fmt1(flow.consumed)}` }),
      el('span', { class: 'flow-stock mono', text: fmt(world.stock[id]) }),
    ]);
  });
  children.push(
    section(
      'Neraca Ekonomi (24 Jam Terakhir)',
      [
        el('div', { class: 'flow-header-row' }, [
          el('span', { text: 'Komoditas' }),
          el('span', { text: 'Dibuat', class: 'text-right' }),
          el('span', { text: 'Dipakai', class: 'text-right' }),
          el('span', { text: 'Stok', class: 'text-right' }),
        ]),
        ...flowRows,
      ],
      'Menampilkan total produksi dan konsumsi sumber daya dalam siklus 24 jam terakhir.',
      app.renderer.art.icons.economy,
    ),
  );

  const jobRows: Child[] = [];
  for (const id of world.buildingOrder) {
    const b = world.buildings[id];
    if (!b) continue;
    const def = BUILDINGS[b.defId];
    if (def.workers === 0) continue;
    const empty = b.status === 'aktif' && b.workers.length < def.workers;
    jobRows.push(
      el(
        'div',
        {
          class: 'job-row',
          on: {
            click: () => {
              app.ui.selectedBuildingId = id;
              app.ui.selectedCharId = null;
              app.refresh();
            },
          },
        },
        [
          el('span', { class: 'job-name-cell' }, [
            thumbEl(app.renderer.art.buildingIcons[b.defId], 'job-thumb', def.nama),
            el('span', { class: 'job-name', text: def.nama }),
          ]),
          el('span', {
            class: `job-count ${empty ? 'warn-text' : 'good-text'}`,
            text: `${b.workers.length}/${def.workers}`,
          }),
          el('span', { class: 'job-state' }, [
            iconEl(
              b.status === 'aktif' ? app.renderer.art.icons.work : app.renderer.art.icons.build,
              'job-state-icon',
              '',
            ),
            el('span', { text: b.status === 'aktif' ? `${Math.round(b.progress * 100)}% kerja` : 'konstruksi' }),
          ]),
        ],
      ),
    );
  }
  children.push(
    section(
      'Bangunan & Pekerja',
      jobRows,
      'Klik baris bangunan untuk mengatur pekerja secara langsung.',
      app.renderer.art.icons.build,
    ),
  );

  children.push(
    section(
      'Nasihat Penasihat Kerajaan',
      tips(world).map((text) => el('div', { class: 'hint advisor-hint', text })),
      undefined,
      app.renderer.art.icons.info,
    ),
  );

  return el('div', { class: 'detail' }, children);
}

export function createRightPanel(app: AppContext): RightPanel {
  const root = el('aside', { id: 'right-panel', class: 'panel side-panel right' });
  let lastView = '';

  function update(): void {
    const world = app.sim.world;
    const char = app.ui.selectedCharId ? world.characters[app.ui.selectedCharId] : null;
    const building = app.ui.selectedBuildingId ? world.buildings[app.ui.selectedBuildingId] : null;
    const view = char && char.alive ? `char:${char.id}` : building ? `build:${building.id}` : 'overview';

    const scroll = view === lastView ? root.scrollTop : 0;

    if (char && char.alive) root.replaceChildren(renderCharacterDetail(app, char));
    else if (building) root.replaceChildren(renderBuildingDetail(app, building));
    else root.replaceChildren(overview(app));

    root.scrollTop = scroll;
    lastView = view;
  }

  update();
  return { root, update };
}
