import { SETTLEMENT_NAME } from '../data/names';
import { TRAITS } from '../data/traits';

import { decideCharacter } from './ai';
import { clamp, computeSatisfaction, NEED } from './characters';
import { runConstruction } from './construction';
import { dailyTaxIncome } from './economy';
import { maybeStartEvent } from './events';
import { autoAssignHomes, freeBeds } from './jobs';
import { notify, notifyOncePerDay, logChronicle } from './journal';
import { terrainAt } from './map';
import { runHourlyProduction } from './production';
import { checkQuests } from './quests';
import { seasonOf, seasonOfDay, weatherOf, WEATHER_LABEL } from './seasons';
import type { Character, World } from './types';
import { aliveCharacters, recomputeStats, spawnVillager } from './world';
export const SPEEDS = [0, 1, 2, 4] as const;
/** Jam simulasi per detik nyata pada kecepatan 1x. */
export const HOURS_PER_SECOND = 0.35;
/** Pengali kecepatan berjalan saat penduduk berada di atas jalan desa. */
export const ROAD_SPEED_BONUS = 1.6;
/** Warga baru datang setiap beberapa hari bila kepuasan tinggi. */
export const GROWTH_INTERVAL_DAYS = 4;
export const GROWTH_MIN_SATISFACTION = 62;
/** Kelahiran tercatat setiap beberapa ratus hari. */
export const BIRTH_INTERVAL_DAYS = 240;
export const BIRTH_MIN_SATISFACTION = 55;

export class Simulation {
  world: World;
  paused: boolean;
  speed: number;

  constructor(world: World, paused = true, speed = 1) {
    this.world = world;
    this.paused = paused;
    this.speed = speed;
  }

  togglePause(): void {
    this.paused = !this.paused;
  }

  setSpeed(speed: number): void {
    this.speed = speed;
    if (speed === 0) this.paused = true;
  }

  advance(realSeconds: number): void {
    if (this.paused || this.speed === 0) return;
    // Peristiwa menunggu keputusan pemain: waktu berhenti sampai dijawab.
    if (this.world.activeEvent) return;
    const hours = Math.min(realSeconds, 0.5) * HOURS_PER_SECOND * this.speed;
    this.advanceGameHours(hours);
  }

  /** Inti loop: potong waktu menjadi langkah paling jauh 1 jam. */
  advanceGameHours(hours: number): void {
    const w = this.world;
    let remaining = hours;
    let guard = 0;
    while (remaining > 1e-9 && guard++ < 5000) {
      const untilNextHour = Math.floor(w.clock.totalHours) + 1 - w.clock.totalHours;
      const step = Math.min(remaining, Math.max(1e-6, untilNextHour));
      w.clock.advance(step);
      remaining -= step;
      this.continuous(step);
      const hourIndex = Math.floor(w.clock.totalHours);
      if (hourIndex > w.lastProcessedHour) {
        w.lastProcessedHour = hourIndex;
        this.hourTick();
      }
    }
    recomputeStats(w);
  }

  private continuous(dh: number): void {
    const w = this.world;
    const hungerMul = seasonOf(w).hungerMul;
    const comfort = w.stats.comfort;
    const modifiers = w.stats.modifiers;
    for (const id of w.characterOrder) {
      const c = w.characters[id];
      if (!c || !c.alive) continue;

      const sleeping = c.activity === 'tidur';
      const working = c.activity === 'bekerja' || c.activity === 'membangun';

      c.needs.satiety -= (sleeping ? NEED.satietyDecaySleep : NEED.satietyDecay) * hungerMul * dh;
      if (sleeping) c.needs.energy += NEED.energyRecover * dh;
      else c.needs.energy -= (working ? NEED.energyDecayWork : NEED.energyDecay) * dh;
      c.needs.satiety = clamp(c.needs.satiety);
      c.needs.energy = clamp(c.needs.energy);
      c.lastMealAge += dh;

      if (c.needs.satiety <= 0) {
        c.health -= 6 * dh;
        if (c.health <= 0) {
          this.killCharacter(c, 'kelaparan');
          continue;
        }
      } else if (c.health < 100) {
        c.health = Math.min(100, c.health + 2 * dh);
      }

      this.moveCharacter(c, dh);
      c.satisfaction = computeSatisfaction(c, !!c.home, comfort, modifiers);
    }
  }

  private moveCharacter(c: Character, dh: number): void {
    if (c.path.length === 0) return;
    const onRoad = terrainAt(this.world.map, Math.round(c.pos.x), Math.round(c.pos.y)) === 'jalan';
    let budget = NEED.moveSpeed * dh * (onRoad ? ROAD_SPEED_BONUS : 1);
    while (budget > 0 && c.path.length > 0) {
      const next = c.path[0];
      const dx = next.x - c.pos.x;
      const dy = next.y - c.pos.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 1e-6) {
        c.pos.x = next.x;
        c.pos.y = next.y;
        c.path.shift();
        continue;
      }
      if (dist <= budget) {
        c.pos.x = next.x;
        c.pos.y = next.y;
        c.path.shift();
        budget -= dist;
      } else {
        c.pos.x += (dx / dist) * budget;
        c.pos.y += (dy / dist) * budget;
        budget = 0;
      }
    }
    if (c.path.length === 0 && c.intent) {
      c.activity = c.intent;
      c.intent = null;
      if (c.activity === 'tidur') c.reason = c.home ? 'Tidur di rumah' : 'Tidur di tanah';
    }
  }

  private hourTick(): void {
    const w = this.world;
    const hour = w.clock.hourOfDay;
    if (hour === 0) this.dailyTick();

    for (const id of w.characterOrder) {
      const c = w.characters[id];
      if (c && c.alive) decideCharacter(w, c);
    }

    runHourlyProduction(w);
    runConstruction(w);
    recomputeStats(w);
    checkQuests(w);
  }

  private dailyTick(): void {
    const w = this.world;
    if (w.lastDailyDay === w.clock.day) return;
    w.lastDailyDay = w.clock.day;

    w.tradedToday = 0;
    w.effects = w.effects.filter((e) => e.untilDay >= w.clock.day);

    w.lastDayFlows = structuredClone(w.flows);
    w.flows = {
      kayu: { produced: 0, consumed: 0 },
      gandum: { produced: 0, consumed: 0 },
      tepung: { produced: 0, consumed: 0 },
      roti: { produced: 0, consumed: 0 },
    };
    this.announceSeason();
    this.winterFirewood();

    // Hutan tumbuh kembali perlahan.
    for (const tile of w.map.tiles) {
      if (tile.terrain === 'hutan') tile.forest = Math.min(240, tile.forest + 4);
    }

    // Loyalitas bergerak menuju target yang dijelaskan oleh kondisi hidup + sifat.
    for (const c of aliveCharacters(w)) {
      let bias = 0;
      for (const t of c.traits) bias += TRAITS[t].loyaltyBias;
      const target = 45 + (c.satisfaction - 50) * 0.6 + bias * 2;
      const delta = clamp(target - c.loyalty, -3, 3);
      c.loyalty = clamp(c.loyalty + delta);
    }

    const assigned = autoAssignHomes(w);
    if (assigned > 0) notify(w, `${assigned} penduduk pindah ke rumah yang tersedia.`, 'info');

    this.collectTax();
    this.growPopulation();
    maybeStartEvent(w);

    if (w.stats.foodDays < 2) {
      notifyOncePerDay(w, 'foodLow', `Persediaan pangan menipis (${w.stats.foodDays.toFixed(1)} hari).`, 'warn');
    }
    if (w.stats.storageUsed >= w.stats.storageCapacity - 1) {
      notifyOncePerDay(w, 'storageFullDay', 'Gudang penuh. Sebagian hasil produksi terbuang.', 'warn');
    }
    if (w.stats.homeless > 0) {
      notifyOncePerDay(w, 'homelessDay', `${w.stats.homeless} penduduk belum punya rumah.`, 'info');
    }
  }

  /** Pengumuman pergantian musim dan peringatan dini sebelum musim dingin. */
  private announceSeason(): void {
    const w = this.world;
    const day = w.clock.day;
    const season = seasonOfDay(day);
    const previous = day > 1 ? seasonOfDay(day - 1) : null;
    if (previous && previous.id !== season.id) {
      logChronicle(w, 'umum', `${season.nama} tiba. ${season.deskripsi}`);
      notify(w, `${season.nama} tiba. ${season.deskripsi}`, season.id === 'dingin' ? 'warn' : 'info');
    } else if (day > 1) {
      const weather = weatherOf(w);
      if (weather === 'hujan' || weather === 'salju') {
        notifyOncePerDay(w, 'weather', `Cuaca hari ini: ${WEATHER_LABEL[weather].toLowerCase()}.`, 'info');
      }
    }
    // Peringatan dini: dua hari sebelum musim dingin bila persediaan belum cukup.
    if (season.id === 'gugur' && ((day - 1) % 8) + 1 >= 7) {
      const need = Math.ceil(w.stats.population * 2.2 * 8);
      const food = w.stats.foodDays * Math.max(0.5, w.stats.population * 2.2);
      if (food < need) {
        notifyOncePerDay(
          w,
          'winterWarn',
          `Musim dingin segera tiba. Ladang akan hampir berhenti; targetkan pangan untuk sekitar ${need} porsi dan kayu bakar.`,
          'warn',
        );
      }
    }
  }

  /** Musim dingin: setiap hari rumah membakar kayu. Kekurangan kayu membuat warga kedinginan. */
  private winterFirewood(): void {
    const w = this.world;
    if (seasonOf(w).id !== 'dingin') return;
    const need = Math.ceil(w.stats.population * 0.6);
    if (need <= 0) return;
    if (w.stock.kayu >= need) {
      w.stock.kayu -= need;
      w.flows.kayu.consumed += need;
      return;
    }
    const burned = Math.floor(w.stock.kayu);
    w.stock.kayu -= burned;
    w.flows.kayu.consumed += burned;
    w.effects = w.effects.filter((e) => e.id !== 'cold');
    w.effects.push({ id: 'cold', label: 'Kedinginan (kayu bakar habis)', untilDay: w.clock.day, mood: -8 });
    notifyOncePerDay(w, 'cold', 'Kayu bakar habis. Warga kedinginan dan kepuasan merosot.', 'bad');
  }

  private collectTax(): void {
    const w = this.world;
    const income = dailyTaxIncome(w);
    w.money += income;
    w.lastTaxIncome = income;
    if (income > 0) {
      logChronicle(
        w,
        'ekonomi',
        `Pajak harian ditarik: ${income} koin dari ${w.stats.population} penduduk (kepuasan ${Math.round(w.stats.avgSatisfaction)}%).`,
      );
    }
  }

  private growPopulation(): void {
    const w = this.world;
    const day = w.clock.day;
    const satisfaction = w.stats.avgSatisfaction;

    if (day - w.lastGrowthDay >= GROWTH_INTERVAL_DAYS) {
      w.lastGrowthDay = day;
      if (satisfaction >= GROWTH_MIN_SATISFACTION) {
        if (freeBeds(w) <= 0) {
          notifyOncePerDay(
            w,
            'growthNoBed',
            'Banyak warga ingin menetap, tetapi tidak ada rumah kosong. Bangun hunian baru.',
            'warn',
          );
        } else {
          const villager = spawnVillager(w, { reason: 'Penduduk baru yang tertarik pada permukiman sejahtera' });
          autoAssignHomes(w);
          logChronicle(
            w,
            'kesejahteraan',
            `${villager.name} (${villager.age} tahun) datang menetap karena permukiman dianggap sejahtera.`,
          );
          notify(w, `${villager.name} datang sebagai warga baru.`, 'good');
        }
      }
    }

    if (day - w.lastBirthDay >= BIRTH_INTERVAL_DAYS) {
      w.lastBirthDay = day;
      if (satisfaction >= BIRTH_MIN_SATISFACTION && w.stats.population >= 2) {
        if (freeBeds(w) <= 0) {
          notifyOncePerDay(
            w,
            'birthNoBed',
            'Sebuah keluarga menantikan bayi, tetapi rumah penuh. Sediakan kasur baru.',
            'warn',
          );
        } else {
          const baby = spawnVillager(w, { age: 0, reason: 'Bayi yang baru lahir di permukiman' });
          baby.needs.satiety = 100;
          baby.needs.energy = 100;
          autoAssignHomes(w);
          logChronicle(w, 'kesejahteraan', `${baby.name} lahir ke dunia di ${SETTLEMENT_NAME}.`);
          notify(w, `${baby.name} lahir sebagai warga baru permukiman.`, 'good');
        }
      }
    }
  }

  private killCharacter(c: Character, cause: string): void {
    const w = this.world;
    c.alive = false;
    c.health = 0;
    c.deathCause = cause;
    c.activity = 'menganggur';
    c.path = [];
    c.intent = null;
    c.target = null;
    if (c.workplace) {
      const b = w.buildings[c.workplace];
      if (b) b.workers = b.workers.filter((id) => id !== c.id);
    }
    c.workplace = null;
    c.home = null;
    logChronicle(w, 'kematian', `${c.name} (${c.age} tahun) meninggal karena ${cause}.`);
    notify(w, `${c.name} meninggal karena ${cause}.`, 'bad');
  }
}
