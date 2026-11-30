import { SETTLEMENT_NAME } from '../data/names';
import { RESOURCES, RESOURCE_IDS, type ResourceId } from '../data/resources';
import { activeMarket } from '../sim/market';
import { dayInSeason, DAYS_PER_SEASON, seasonOf, weatherOf, WEATHER_LABEL, yearOfDay } from '../sim/seasons';

import type { AppContext } from './context';
import { el, fmt, fmt1, iconEl } from './dom';

export interface TopBar {
  root: HTMLElement;
  update(): void;
}

export function createTopBar(app: AppContext): TopBar {
  const world = () => app.sim.world;

  const timeEl = el('div', { class: 'tb-time' });
  const pauseBadge = el('span', { class: 'tb-pause-badge', text: 'DIJEDA' });
  const settlementEl = el('div', { class: 'tb-settlement', text: SETTLEMENT_NAME });

  const speedButtons: { value: number; node: HTMLButtonElement }[] = [];
  const speedGroup = el('div', { class: 'speed-group' });

  const pauseImg = el('img', { class: 'speed-icon', attrs: { src: app.renderer.art.icons.pause, alt: '' } });
  const pauseBtn = el(
    'button',
    {
      class: 'speed-btn pause-btn',
      tip: 'Jeda / lanjutkan simulasi (Spasi)',
    },
    [pauseImg],
  );
  pauseBtn.addEventListener('click', () => {
    app.sim.togglePause();
    app.refresh();
  });
  speedGroup.append(pauseBtn);

  for (const [value, label] of [
    [1, '1×'],
    [2, '2×'],
    [4, '4×'],
  ] as [number, string][]) {
    const node = el('button', {
      class: 'speed-btn',
      text: label,
      tip: `Kecepatan ${value}× (${value} jam game per detik)`,
    });
    node.addEventListener('click', () => {
      app.sim.paused = false;
      app.sim.setSpeed(value);
      app.refresh();
    });
    speedButtons.push({ value, node });
    speedGroup.append(node);
  }

  const resourceValues = {} as Record<ResourceId, HTMLElement>;
  const moneyValue = el('span', { class: 'chip-value', text: '0' });
  const moneyChip = el(
    'div',
    { class: 'chip money-chip', dataset: { tip: 'Kas kerajaan untuk membiayai pembangunan' } },
    [
      el('img', { class: 'chip-icon', attrs: { src: app.renderer.art.icons.money, alt: 'Koin' } }),
      el('span', { class: 'chip-label', text: 'Koin' }),
      moneyValue,
    ],
  );
  const resourceChips = [
    moneyChip,
    ...RESOURCE_IDS.map((id) => {
      const value = el('span', { class: 'chip-value', text: '0' });
      resourceValues[id] = value;
      const chip = el('div', { class: 'chip', dataset: { tip: RESOURCES[id].deskripsi } }, [
        el('img', { class: 'chip-icon', attrs: { src: app.renderer.art.icons[id], alt: RESOURCES[id].nama } }),
        el('span', { class: 'chip-label', text: RESOURCES[id].nama }),
        value,
      ]);
      return chip;
    }),
  ];

  const seasonIcon = el('img', { class: 'season-icon', attrs: { src: '', alt: '' } });
  const weatherIcon = el('img', { class: 'season-icon weather-icon', attrs: { src: '', alt: '' } });
  const seasonName = el('span', { class: 'season-name' });
  const seasonDay = el('span', { class: 'season-day mono' });
  const seasonChip = el('div', { class: 'season-chip' }, [
    seasonIcon,
    el('div', { class: 'season-text' }, [seasonName, seasonDay]),
    weatherIcon,
  ]);

  const popEl = el('span', { class: 'tb-stat-value' });
  const satEl = el('span', { class: 'tb-stat-value' });
  const foodEl = el('span', { class: 'tb-stat-value' });
  const storeEl = el('span', { class: 'tb-stat-value' });

  const dialItem = (icon: string, label: string, tip: string, onClick: () => void): HTMLButtonElement => {
    const node = el('button', { class: 'dial-item', tip }, [
      iconEl(icon, 'dial-item-icon', ''),
      el('span', { class: 'dial-item-label', text: label }),
    ]);
    node.addEventListener('click', onClick);
    return node;
  };

  const openModal = (kind: 'save' | 'help'): void => {
    app.ui.modal = kind;
    app.ui.settingsOpen = false;
    app.refresh();
  };

  const saveItem = dialItem(app.renderer.art.icons.save, 'Simpan / Muat', 'Simpan atau muat permainan', () =>
    openModal('save'),
  );
  const helpItem = dialItem(app.renderer.art.icons.help, 'Bantuan', 'Kontrol dan aturan simulasi', () =>
    openModal('help'),
  );
  const xrayItem = dialItem(
    app.renderer.art.extra.eye,
    'Tembus pandang',
    'Bangunan di depan warga memudar (Tab)',
    () => {
      app.renderer.xray = !app.renderer.xray;
      app.ui.settingsOpen = false;
      app.refresh();
    },
  );
  const settingsDial = el('div', { class: 'speed-dial settings-dial' }, [saveItem, helpItem, xrayItem]);

  const tradeBtn = el(
    'button',
    {
      class: 'tb-settings-btn tb-panel-btn',
      tip: 'Buka Pasar untuk berdagang',
      attrs: { 'aria-label': 'Buka Pasar' },
    },
    [iconEl(app.renderer.art.extra.coinbag, 'tb-settings-icon', '')],
  );
  tradeBtn.addEventListener('click', () => {
    if (!activeMarket(app.sim.world)) {
      app.feedback('Bangun Pasar (menu Sipil) untuk membuka perdagangan.', 'warn');
      return;
    }
    app.ui.modal = 'trade';
    app.refresh();
  });

  const settingsBtn = el(
    'button',
    {
      class: 'tb-settings-btn',
      tip: 'Pengaturan permainan',
      attrs: { 'aria-label': 'Pengaturan permainan' },
    },
    [iconEl(app.renderer.art.icons.settings, 'tb-settings-icon', '')],
  );
  settingsBtn.addEventListener('click', () => {
    app.ui.settingsOpen = !app.ui.settingsOpen;
    app.refresh();
  });

  const peopleBtn = el(
    'button',
    {
      class: 'tb-settings-btn tb-panel-btn',
      tip: 'Buka / tutup panel Rakyat',
      attrs: { 'aria-label': 'Buka atau tutup panel Rakyat' },
    },
    [iconEl(app.renderer.art.icons.population, 'tb-settings-icon', '')],
  );
  peopleBtn.addEventListener('click', () => {
    app.ui.leftOpen = !app.ui.leftOpen;
    app.refresh();
  });

  const summaryBtn = el(
    'button',
    {
      class: 'tb-settings-btn tb-panel-btn',
      tip: 'Buka / tutup panel Ringkasan Kerajaan',
      attrs: { 'aria-label': 'Buka atau tutup panel Ringkasan Kerajaan' },
    },
    [iconEl(app.renderer.art.icons.crown, 'tb-settings-icon', '')],
  );
  summaryBtn.addEventListener('click', () => {
    app.ui.rightOpen = !app.ui.rightOpen;
    app.refresh();
  });

  const actions = el('div', { class: 'tb-actions' }, [tradeBtn, peopleBtn, summaryBtn, settingsBtn, settingsDial]);

  const stat = (icon: string, label: string, tip: string, value: HTMLElement): HTMLElement =>
    el('div', { class: 'tb-stat', dataset: { tip } }, [
      el('span', { class: 'tb-stat-label' }, [iconEl(icon, 'tb-stat-icon', ''), el('span', { text: label })]),
      value,
    ]);

  const root = el('header', { id: 'topbar' }, [
    el('div', { class: 'tb-status' }, [
      el('div', { class: 'tb-clock' }, [el('div', { class: 'tb-clock-top' }, [settlementEl, pauseBadge]), timeEl]),
      el('span', { class: 'tb-divider', attrs: { 'aria-hidden': 'true' } }),
      speedGroup,
      seasonChip,
    ]),
    el('div', { class: 'tb-resources' }, resourceChips),
    el('div', { class: 'tb-spacer' }),
    el('div', { class: 'tb-stats' }, [
      stat(app.renderer.art.icons.population, 'Penduduk', 'Jumlah penduduk yang hidup', popEl),
      stat(app.renderer.art.icons.satisfaction, 'Kepuasan', 'Rata-rata kepuasan penduduk permukiman', satEl),
      stat(app.renderer.art.icons.food, 'Pangan', 'Perkiraan hari persediaan pangan bertahan', foodEl),
      stat(app.renderer.art.icons.storage, 'Gudang', 'Kapasitas lumbung yang terpakai', storeEl),
    ]),
    actions,
  ]);

  /**
   * Topbar diperbarui setiap frame, jadi penulisan DOM diminimalkan:
   * nilai teks hanya ditulis bila berubah, dan tooltip panjang hanya
   * disusun ulang ketika isinya memang berbeda.
   */
  const setText = (node: HTMLElement, value: string): void => {
    if (node.textContent !== value) node.textContent = value;
  };

  const setTip = (node: HTMLElement, value: string): void => {
    if (node.dataset.tip !== value) node.dataset.tip = value;
  };

  const update = (): void => {
    const w = world();
    setText(timeEl, w.clock.format());
    setText(settlementEl, SETTLEMENT_NAME);

    const season = seasonOf(w);
    const weather = weatherOf(w);
    seasonIcon.src = app.renderer.art.extra[season.id];
    const wIcon =
      weather === 'hujan' ? 'hujan' : weather === 'salju' ? 'salju' : weather === 'berawan' ? 'awan' : 'panas';
    weatherIcon.src = app.renderer.art.extra[wIcon];
    setText(seasonName, season.nama);
    setText(seasonDay, `Th ${yearOfDay(w.clock.day)} · H${dayInSeason(w.clock.day)}/${DAYS_PER_SEASON}`);
    setTip(
      seasonChip,
      `${season.nama}\n${season.deskripsi}\n\nCuaca: ${WEATHER_LABEL[weather]}\nHasil ladang ×${season.farmMul}`,
    );
    setTip(weatherIcon, WEATHER_LABEL[weather]);
    tradeBtn.classList.toggle('dim', !activeMarket(w));
    xrayItem.classList.toggle('active', app.renderer.xray);

    for (const id of RESOURCE_IDS) {
      const value = resourceValues[id];
      setText(value, fmt(w.stock[id]));
      const flow = w.lastDayFlows[id];
      const chip = value.parentElement;
      if (chip) {
        setTip(
          chip,
          `${RESOURCES[id].nama}\n${RESOURCES[id].deskripsi}\n\nHari terakhir: +${fmt1(flow.produced)} dibuat, -${fmt1(flow.consumed)} terpakai.`,
        );
      }
    }

    const moneyText = fmt(w.money);
    if (moneyValue.textContent !== moneyText) {
      moneyChip.classList.remove('flash');
      void moneyChip.offsetWidth;
      moneyChip.classList.add('flash');
    }
    setText(moneyValue, moneyText);
    setTip(
      moneyChip,
      `Kas kerajaan: ${moneyText} koin\nPajak terakhir: +${fmt(w.lastTaxIncome)} koin\nDipakai untuk biaya pembangunan, selain sumber daya.`,
    );

    setText(popEl, fmt(w.stats.population));
    const sat = Math.round(w.stats.avgSatisfaction);
    setText(satEl, `${sat}%`);
    satEl.className = `tb-stat-value ${sat >= 65 ? 'good' : sat >= 45 ? 'warn' : 'bad'}`;

    setText(foodEl, `${fmt1(w.stats.foodDays)} hari`);
    foodEl.className = `tb-stat-value ${w.stats.foodDays >= 5 ? 'good' : w.stats.foodDays >= 2 ? 'warn' : 'bad'}`;

    const storePercent = Math.round((w.stats.storageUsed / Math.max(1, w.stats.storageCapacity)) * 100);
    setText(storeEl, `${fmt(w.stats.storageUsed)}/${fmt(w.stats.storageCapacity)}`);
    storeEl.className = `tb-stat-value ${storePercent >= 90 ? 'bad' : storePercent >= 75 ? 'warn' : ''}`;

    pauseBtn.classList.toggle('active', app.sim.paused);
    pauseImg.src = app.sim.paused ? app.renderer.art.icons.play : app.renderer.art.icons.pause;
    setTip(pauseBtn, app.sim.paused ? 'Lanjutkan simulasi (Spasi)' : 'Jeda simulasi (Spasi)');
    settingsBtn.classList.toggle('active', app.ui.settingsOpen);
    settingsDial.classList.toggle('open', app.ui.settingsOpen);
    peopleBtn.classList.toggle('active', app.ui.leftOpen);
    summaryBtn.classList.toggle('active', app.ui.rightOpen);
    root.classList.toggle('paused', app.sim.paused);

    for (const item of speedButtons) {
      item.node.classList.toggle('active', !app.sim.paused && app.sim.speed === item.value);
    }
  };

  update();
  return { root, update };
}
