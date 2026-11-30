import { BUILDINGS, BUILDING_HOTKEYS, BUILDING_IDS } from '../data/buildings';
import { RESOURCES, RESOURCE_IDS } from '../data/resources';
import { describeEvent, resolveEvent } from '../sim/events';
import { activeMarket, canTrade, quote, trade, TRADE_DAILY_LIMIT, unitPrices } from '../sim/market';
import { deserialize } from '../sim/save';

import type { AppContext } from './context';
import { button, el, fmt, iconEl } from './dom';
import { deleteSlot, downloadSave, loadFromSlot, saveToSlot, slotInfo } from './saveStorage';

const CATEGORY_LABEL: Record<string, string> = {
  pembangunan: 'Pembangunan',
  ekonomi: 'Ekonomi',
  kesejahteraan: 'Kesejahteraan',
  kematian: 'Kematian',
  umum: 'Umum',
};

const CATEGORY_ICON: Record<string, 'build' | 'economy' | 'kesejahteraan' | 'kematian' | 'umum'> = {
  pembangunan: 'build',
  ekonomi: 'economy',
  kesejahteraan: 'kesejahteraan',
  kematian: 'kematian',
  umum: 'umum',
};

function close(app: AppContext): void {
  app.ui.modal = 'none';
  app.refresh();
}

function card(app: AppContext, title: string, children: HTMLElement[]): HTMLElement {
  return el('div', { class: 'modal' }, [
    el('div', { class: 'modal-head' }, [
      el('h2', { class: 'modal-title', text: title }),
      button('Tutup', () => close(app), { class: 'small', icon: app.renderer.art.icons.close }),
    ]),
    el('div', { class: 'modal-body' }, children),
  ]);
}

function chronicleCard(app: AppContext): HTMLElement {
  const world = app.sim.world;
  const entries = world.chronicle.slice().reverse().slice(0, 150);
  const list = el('div', { class: 'chronicle-list' });
  if (entries.length === 0) {
    list.append(el('div', { class: 'muted', text: 'Belum ada catatan.' }));
  }
  for (const entry of entries) {
    list.append(
      el('div', { class: 'chronicle-row' }, [
        el('div', { class: 'chronicle-meta' }, [
          el('span', { class: `tag small-tag cat-${entry.category}` }, [
            iconEl(app.renderer.art.icons[CATEGORY_ICON[entry.category] ?? 'umum'], 'tag-icon', ''),
            el('span', { text: CATEGORY_LABEL[entry.category] ?? entry.category }),
          ]),
          el('span', {
            class: 'muted mono',
            text: `Hari ${entry.day} · ${String(entry.hour).padStart(2, '0')}:${String(entry.minute).padStart(2, '0')}`,
          }),
        ]),
        el('div', { class: 'chronicle-text', text: entry.text }),
      ]),
    );
  }
  return card(app, 'Kronik Kerajaan', [
    el('p', {
      class: 'muted',
      text: 'Catatan kejadian penting: pembangunan, perubahan ekonomi, dan kematian. Kronik lama disimpan hingga 400 catatan.',
    }),
    list,
  ]);
}

function saveCard(app: AppContext): HTMLElement {
  const slots = el('div', { class: 'slot-list' });
  for (let slot = 1; slot <= 3; slot++) {
    const info = slotInfo(slot);
    slots.append(
      el('div', { class: 'save-slot' }, [
        el('div', { class: 'slot-info' }, [
          el('div', { class: 'slot-name', text: `Slot ${slot}` }),
          info
            ? el('div', {
                class: 'muted',
                text: `Hari ${info.day} · ${fmt(info.population)} penduduk · ${new Date(info.savedAt).toLocaleString('id-ID')}`,
              })
            : el('div', { class: 'muted', text: 'Kosong' }),
        ]),
        el('div', { class: 'slot-actions' }, [
          button(
            'Simpan',
            () => {
              const ok = saveToSlot(slot, app.sim);
              app.feedback(
                ok ? `Permainan disimpan ke slot ${slot}.` : 'Penyimpanan lokal tidak tersedia.',
                ok ? 'good' : 'bad',
              );
            },
            { class: 'small', icon: app.renderer.art.icons.save },
          ),
          button(
            'Muat',
            () => {
              const result = loadFromSlot(slot);
              if ('error' in result) {
                app.feedback(result.error, 'warn');
                return;
              }
              app.loadSim(result.sim);
              app.ui.modal = 'none';
              app.feedback(`Slot ${slot} dimuat.`, 'good');
            },
            { class: 'small', disabled: !info, icon: app.renderer.art.icons.load },
          ),
          button(
            'Hapus',
            () => {
              deleteSlot(slot);
              app.refresh();
            },
            { class: 'small danger', disabled: !info, icon: app.renderer.art.icons.trash },
          ),
        ]),
      ]),
    );
  }

  const fileInput = el('input', {
    attrs: { type: 'file', accept: '.json,application/json' },
    style: { display: 'none' },
  });
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    void file.text().then((text) => {
      const result = deserialize(text);
      if ('error' in result) {
        app.feedback(result.error, 'bad');
        return;
      }
      app.loadSim(result.sim);
      app.ui.modal = 'none';
      app.feedback('Berkas simpanan dimuat.', 'good');
    });
  });

  return card(app, 'Simpan & Muat', [
    slots,
    el('div', { class: 'modal-actions' }, [
      button('Ekspor berkas', () => downloadSave(app.sim), { class: 'small', icon: app.renderer.art.icons.export }),
      button('Impor berkas', () => fileInput.click(), { class: 'small', icon: app.renderer.art.icons.import }),
      fileInput,
    ]),
    el('div', { class: 'divider' }),
    el('h3', { class: 'section-title', text: 'Dunia Baru' }),
    el('p', {
      class: 'muted',
      text: 'Membuat permukiman baru dengan seed acak. Simpan permainan sekarang jika belum ingin kehilangan progres.',
    }),
    el('div', { class: 'modal-actions' }, [
      button(
        'Mulai dunia baru',
        () => {
          if (!window.confirm('Mulai dunia baru? Progres yang belum disimpan akan hilang.')) return;
          app.newGame();
          app.ui.modal = 'none';
          app.feedback('Dunia baru dimulai dengan seed acak.', 'info');
        },
        { class: 'small danger', icon: app.renderer.art.icons.trash },
      ),
    ]),
  ]);
}

function eventCard(app: AppContext): HTMLElement {
  const view = describeEvent(app.sim.world);
  if (!view) {
    return card(app, 'Peristiwa', [el('p', { class: 'muted', text: 'Tidak ada peristiwa yang menunggu.' })]);
  }
  const choices = el('div', { class: 'event-choices' });
  view.choices.forEach((choice, index) => {
    const node = el(
      'button',
      {
        class: `event-choice tone-${choice.tone}`,
        disabled: choice.disabled,
        on: {
          click: () => {
            const result = resolveEvent(app.sim.world, index);
            if (!result.ok) {
              app.feedback(result.message, 'warn');
              return;
            }
            app.ui.modal = 'none';
            app.feedback(result.message, choice.tone === 'risk' ? 'warn' : 'good');
          },
        },
      },
      [
        el('span', { class: 'event-choice-label', text: choice.label }),
        el('span', { class: 'event-choice-hint', text: choice.disabled ? choice.reason : choice.hint }),
      ],
    );
    choices.append(node);
  });
  return el('div', { class: 'modal event-modal' }, [
    el('div', { class: 'modal-head event-head' }, [
      iconEl(app.renderer.art.extra.scroll, 'event-icon', ''),
      el('h2', { class: 'modal-title', text: view.judul }),
    ]),
    el('div', { class: 'modal-body' }, [
      el('p', { class: 'event-text', text: view.teks }),
      el('p', { class: 'muted text-sm', text: 'Waktu berhenti sampai Anda memutuskan.' }),
      choices,
    ]),
  ]);
}

function tradeCard(app: AppContext): HTMLElement {
  const world = app.sim.world;
  const market = activeMarket(world);
  const rows = el('div', { class: 'trade-rows' });
  for (const res of RESOURCE_IDS) {
    const prices = unitPrices(world, res);
    const mk = (qty: number, mode: 'buy' | 'sell'): HTMLButtonElement => {
      const check = canTrade(world, res, qty, mode);
      const total = quote(world, res, qty, mode);
      return button(
        `${mode === 'buy' ? 'Beli' : 'Jual'} ${qty}`,
        () => {
          const result = trade(world, res, qty, mode);
          if (!result.ok) app.feedback(result.reason, 'warn');
          else app.refresh();
        },
        {
          class: `small trade-${mode}`,
          disabled: !check.ok,
          tip: check.ok ? `${mode === 'buy' ? 'Bayar' : 'Terima'} ${total} koin` : check.reason,
        },
      );
    };
    rows.append(
      el('div', { class: 'trade-row' }, [
        el('div', { class: 'trade-name' }, [
          iconEl(app.renderer.art.icons[res], 'trade-icon', ''),
          el('div', {}, [
            el('div', { class: 'trade-res', text: RESOURCES[res].nama }),
            el('div', { class: 'muted text-sm mono', text: `Stok ${fmt(world.stock[res])}` }),
          ]),
        ]),
        el('div', { class: 'trade-prices mono' }, [
          el('span', { class: 'trade-buy-price', text: `Beli ${prices.buy.toFixed(1)}` }),
          el('span', { class: 'trade-sell-price', text: `Jual ${prices.sell.toFixed(1)}` }),
        ]),
        el('div', { class: 'trade-actions' }, [mk(5, 'buy'), mk(20, 'buy'), mk(5, 'sell'), mk(20, 'sell')]),
      ]),
    );
  }
  return card(app, 'Pasar Sungai Hijau', [
    el('div', { class: 'trade-summary' }, [
      iconEl(app.renderer.art.icons.money, 'trade-icon', ''),
      el('span', { class: 'trade-money mono', text: `${fmt(world.money)} koin` }),
      el('span', { class: 'muted', text: `Kuota dagang hari ini: ${world.tradedToday}/${TRADE_DAILY_LIMIT} unit` }),
    ]),
    market
      ? el('p', {
          class: 'muted',
          text: 'Harga naik-turun tiap hari dan mengikuti musim: pangan mahal saat musim dingin, murah saat panen raya. Beli saat murah, jual saat mahal.',
        })
      : el('p', { class: 'warn-text', text: 'Belum ada Pasar aktif. Bangun Pasar dari menu Sipil.' }),
    rows,
  ]);
}

function helpCard(app: AppContext): HTMLElement {
  const world = app.sim.world;
  const lines: [string, string][] = [
    ['Klik Kiri', 'Pilih bangunan atau penduduk di peta.'],
    ['Tarik (drag)', 'Geser kamera melihat sudut desa lain.'],
    ['Roda / + / -', 'Perbesar atau perkecil tampilan peta.'],
    ['C', 'Pusatkan kamera kembali ke balai desa.'],
    ['Spasi', 'Jeda atau lanjutkan jalannya simulasi.'],
    ['1 / 2 / 3', 'Kecepatan simulasi 1× / 2× / 4×.'],
    ['Konstruksi', 'Tombol bawah membuka menu Bangun, Move, dan Hapus.'],
    ['B', 'Buka / tutup bilah bangun secara langsung.'],
    [BUILDING_HOTKEYS.join(' '), 'Pintasan cepat menempatkan bangunan dan jalan.'],
    [
      'Luas lahan',
      'Setiap bangunan punya petak lahan (mis. 1×1 atau 2×2). Petak tidak boleh bertumpuk dengan bangunan lain atau menutup jalan.',
    ],
    ['Pengaturan', 'Tombol kanan atas membuka Simpan / Muat dan Bantuan.'],
    ['Tombol panel', 'Dua tombol di kiri tombol Pengaturan membuka / menutup panel Rakyat dan Ringkasan Kerajaan.'],
    ['M', 'Buka / tutup kedua panel samping sekaligus.'],
    ['Tab', 'Nyalakan / matikan mode tembus pandang (bangunan di depan warga memudar).'],
    ['Esc / Klik Kanan', 'Batal menempatkan, memindahkan, membongkar, atau tutup jendela.'],
  ];

  const hotkeyList = BUILDING_IDS.map((id, index) => `${BUILDING_HOTKEYS[index]} = ${BUILDINGS[id].nama}`).join(' · ');
  return card(app, 'Bantuan & Ruang Lingkup', [
    el('h3', { class: 'section-title', text: 'Kontrol' }),
    el(
      'div',
      { class: 'help-grid' },
      lines.map(([key, text]) =>
        el('div', { class: 'help-row' }, [
          el('span', { class: 'help-key', text: key }),
          el('span', { class: 'help-text', text }),
        ]),
      ),
    ),
    el('p', { class: 'muted mono text-sm', text: `Pintasan bangunan: ${hotkeyList}` }),
    el('h3', { class: 'section-title', text: 'Cara kerja simulasi' }),
    el('ul', { class: 'help-list' }, [
      el('li', {
        text: 'Bangunan dikelompokkan menjadi Hunian, Pangan, Industri, Penyimpanan, Sipil, dan Infrastruktur. Setiap kelompok punya ikon dan warna sendiri di bilah konstruksi.',
      }),
      el('li', {
        text: 'Membangun membutuhkan sumber daya dan koin dari kas kerajaan. Koin didapat dari pajak harian yang ditarik otomatis pada pergantian hari.',
      }),
      el('li', {
        text: 'Pajak bergantung pada jumlah penduduk dan rata-rata kepuasan mereka. Warga yang sejahtera membayar lebih besar; fasilitas umum memberi bonus kecil.',
      }),
      el('li', {
        text: 'Setiap beberapa hari, permukiman dengan kepuasan tinggi menerima warga baru bila masih ada kasur kosong. Setiap beberapa ratus hari, keluarga yang sejahtera akan memiliki bayi.',
      }),
      el('li', {
        text: 'Menu Konstruksi di kiri bawah memuat Bangun untuk mendirikan gedung, Move untuk memindahkan bangunan tanpa biaya, dan Hapus untuk membongkar bangunan atau jalan. Sebagian bahan dikembalikan saat membongkar.',
      }),
      el('li', {
        text: 'Jalan desa dibangun langsung dari menu Infrastruktur: satu petak berbiaya 1 kayu + 2 koin, langsung jadi, dan mempercepat perjalanan warga. Petak jalan tidak boleh ditutup bangunan.',
      }),
      el('li', {
        text: 'Saat malam tiba, warga yang punya rumah masuk ke dalam dan tidak digambar di peta. Warga tunawisma tetap terlihat tidur di tanah.',
      }),
      el('li', {
        text: 'Waktu berjalan per jam dengan siklus siang-malam yang lebih tenang: satu hari penuh sekitar 69 detik pada kecepatan 1×. Kebutuhan turun terus-menerus; keputusan penduduk diambil setiap jam.',
      }),
      el('li', {
        text: 'Rantai pangan: Ladang → Gandum → Penggilingan → Tepung → Toko Roti → Roti. Penduduk makan roti; bila habis, mereka makan gandum mentah dan kepuasan turun.',
      }),
      el('li', {
        text: 'Bangunan hanya berproduksi jika ada pekerja yang sudah tiba di lokasi, pada jam kerja 06:00–18:00, bahan tersedia, dan gudang belum penuh.',
      }),
      el('li', {
        text: 'Penduduk tanpa pekerjaan tetap otomatis menjadi tukang bangunan. Jika semua pekerja terikat, konstruksi berhenti.',
      }),
      el('li', {
        text: 'Gudang menyimpan semua sumber daya dengan kapasitas bersama. Hasil yang tidak tertampung terbuang.',
      }),
      el('li', {
        text: 'Kualitas kerja dipengaruhi skill, sifat, dan kepuasan. Skill naik saat bekerja — penduduk menjadi lebih produktif.',
      }),
    ]),
    el('h3', { class: 'section-title', text: 'Mekanik baru' }),
    el('ul', { class: 'help-list' }, [
      el('li', {
        text: 'Musim: setahun = 4 musim × 8 hari. Gugur memberi panen raya (+35%), dingin hampir menghentikan ladang, warga lebih cepat lapar, dan rumah membakar kayu bakar tiap hari. Timbun pangan dan kayu sebelum dingin!',
      }),
      el('li', {
        text: 'Cuaca: hujan menyuburkan ladang, salju menurunkannya sedikit. Cuaca ditentukan seed dan hari.',
      }),
      el('li', {
        text: 'Peristiwa: pedagang, pengungsi, tikus, perampok, kebakaran, kemarau, dan lainnya muncul tiap beberapa hari. Waktu berhenti sampai Anda memilih; setiap pilihan punya akibat nyata.',
      }),
      el('li', {
        text: 'Pasar: harga beli/jual berubah harian dan mengikuti musim. Menara Jaga dan Sumur mengurangi kerugian akibat perampok dan kebakaran.',
      }),
      el('li', {
        text: 'Titah Raja: tujuan berurutan (panel atas tengah) dengan hadiah koin dan bahan. Klaim saat selesai.',
      }),
      el('li', {
        text: 'Pajak: pilih Ringan, Normal, atau Berat di Ringkasan Kerajaan. Pajak berat menambah kas tetapi menurunkan kepuasan.',
      }),
      el('li', {
        text: 'Jarak bangunan: bangunan tinggi wajib menyisakan 1 petak kosong dari bangunan lain agar tidak saling menutupi. Ladang dan alun-alun dikecualikan.',
      }),
    ]),
    el('h3', { class: 'section-title', text: 'Status pengembangan' }),
    el('p', {
      class: 'muted',
      text: 'Ini Tahap 1 (vertical slice): waktu, karakter dan kebutuhan, pekerjaan, produksi, penyimpanan, konstruksi, kepuasan, kas dan pajak, pertumbuhan penduduk, kronik, dan save/load. Belum ada: bangsawan, jabatan, faksi, agama, teknologi, militer, diplomasi, pernikahan, dan suksesi — itu Tahap 2–6 pada GDD.',
    }),
    el('p', { class: 'muted mono', text: `Seed dunia: ${world.seed}` }),
    el('div', { class: 'modal-actions' }, [
      button(
        'Buka Kronik Kerajaan',
        () => {
          app.ui.modal = 'chronicle';
          app.refresh();
        },
        { class: 'small', icon: app.renderer.art.icons.chronicle },
      ),
    ]),
  ]);
}

export function renderModals(app: AppContext): void {
  const host = document.getElementById('modal-root');
  if (!host) return;
  if (app.ui.modal === 'none') {
    host.classList.remove('open');
    host.replaceChildren();
    return;
  }
  host.classList.add('open');
  const content =
    app.ui.modal === 'chronicle'
      ? chronicleCard(app)
      : app.ui.modal === 'save'
        ? saveCard(app)
        : app.ui.modal === 'event'
          ? eventCard(app)
          : app.ui.modal === 'trade'
            ? tradeCard(app)
            : helpCard(app);
  const blocking = app.ui.modal === 'event';
  host.replaceChildren(
    el(
      'div',
      {
        class: 'modal-backdrop',
        on: {
          click: (event) => {
            if (event.target === event.currentTarget && !blocking) close(app);
          },
        },
      },
      [content],
    ),
  );
}
