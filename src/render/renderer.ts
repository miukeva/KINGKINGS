import { BUILDINGS, isFieldBuilding, isFlatBuilding, type BuildingId } from '../data/buildings';
import { defSize, footprintCenter, footprintTiles } from '../sim/footprint';
import type { Terrain } from '../sim/map';
import { seasonOf, weatherOf, type SeasonId, type WeatherId } from '../sim/seasons';
import type { Building, SimFx, World } from '../sim/types';

import { createArt, tintCanvas, TILE_H, TILE_W, type Art } from './art';
import { Camera, MIN_ZOOM } from './camera';
import { CLOUD_SHADOW, LANTERN_GLOW, WINDOW_GLOW } from './effects';

export interface RenderState {
  hoverTile: { x: number; y: number } | null;
  selectedBuildingId: string | null;
  selectedCharacterId: string | null;
  placeDef: BuildingId | null;
  placeValid: boolean;
  moveDef: BuildingId | null;
  moveValid: boolean;
}

type Drawable =
  | { depth: number; kind: 'building'; b: Building }
  | { depth: number; kind: 'tree'; x: number; y: number; variant: number }
  | { depth: number; kind: 'char'; id: string };

interface FloatText {
  x: number;
  y: number;
  life: number;
  text: string;
  color: string;
  icon: string | null;
  key: string;
}

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  hue: number;
}

interface Ring {
  x: number;
  y: number;
  life: number;
  color: string;
}

interface SeasonArt {
  fields: Art['fields'];
  tiles: Record<Terrain, HTMLCanvasElement[]>;
  tree: HTMLCanvasElement[];
}

/** Titik fokus yang tidak boleh tertutup bangunan/pohon di depannya. */
interface FocusPoint {
  sx: number;
  sy: number;
  depth: number;
}

interface SmokeParticle {
  color?: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  size: number;
}

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly art: Art;
  readonly camera = new Camera();

  private width = 800;
  private height = 600;
  private dpr = 1;

  // Animasi & partikel
  private animTime = 0;
  private lastTime = 0;
  private smokeParticles: SmokeParticle[] = [];
  private ambientParticles: AmbientParticle[] = [];
  private millAngle = 0;
  private charFacings: Map<string, number> = new Map(); // -1 kiri, 1 kanan
  private prevCharPos: Map<string, { x: number; y: number }> = new Map();
  /** Bangunan/pohon yang menutupi warga atau sorotan dibuat semi transparan. */
  xray = true;
  private fade = new Map<string, number>();
  private floatTexts: FloatText[] = [];
  private rings: Ring[] = [];
  private weatherParticles: WeatherParticle[] = [];
  private weatherKey = '';
  private seasonArt = new Map<SeasonId, SeasonArt>();
  private iconImages = new Map<string, HTMLImageElement>();
  private focus: FocusPoint[] = [];
  private currentFields: Art['fields'] | null = null;

  /* Cache derivasi render (dihitung sekali, dipakai ulang tiap frame). */
  private spriteScales = new Map<BuildingId, number>();
  private drawables: Drawable[] = [];
  private flatBuildings: Building[] = [];
  private cliffCanvas: HTMLCanvasElement | null = null;
  private cliffSignature = '';
  private cliffOrigin = { x: 0, y: 0 };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D tidak tersedia');
    this.ctx = ctx;
    this.art = createArt();
    this.initAmbientParticles();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  private initAmbientParticles(): void {
    // Inisialisasi 40 partikel atmosfer (kunang-kunang di malam hari, serbuk emas di siang hari)
    for (let i = 0; i < 40; i++) {
      this.ambientParticles.push({
        x: Math.random() * 800 - 400,
        y: Math.random() * 600 - 300,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 5,
        phase: Math.random() * Math.PI * 2,
        size: 1 + Math.random() * 1.8,
      });
    }
  }

  resize(): void {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  get viewport(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  centerOnVillage(): void {
    this.camera.centerOnTile(14, 15);
    const fit = Math.min(this.width / 700, this.height / 420);
    this.camera.zoom = Math.max(MIN_ZOOM, Math.min(2.4, fit));
    this.camera.clampZoom();
  }

  pickTile(screenX: number, screenY: number): { x: number; y: number } {
    return this.camera.screenToTile(screenX, screenY, this.width, this.height);
  }

  /**
   * Skala gambar bangunan agar lebar visualnya selaras dengan luas petak.
   * Petak 1×1 memakai sprite kecil, 2×2 sedang, dan 3×3 paling besar,
   * sehingga bangunan tidak lagi tampak menutupi petak tetangga.
   *
   * Skala hanya bergantung pada definisi bangunan, jadi hasilnya di-cache.
   */
  private spriteScale(defId: BuildingId): number {
    const cached = this.spriteScales.get(defId);
    if (cached !== undefined) return cached;
    const [w, h] = defSize(defId);
    const sprite = this.art.buildings[defId];
    const targetWidth = (w + h) * (TILE_W / 2) + 6;
    const scale = targetWidth / Math.max(1, sprite.width);
    this.spriteScales.set(defId, scale);
    return scale;
  }

  render(world: World, state: RenderState): void {
    const now = performance.now() / 1000;
    const dt = this.lastTime > 0 ? Math.min(0.1, now - this.lastTime) : 0.016;
    this.lastTime = now;
    this.animTime += dt;

    this.drainFx(world);
    this.updateParticles(world, dt);
    this.updateMill(world, dt);
    this.updateWeather(world, dt);

    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    // Latar belakang gradien tanah kerajaan
    const bgGrad = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      50,
      this.width / 2,
      this.height / 2,
      Math.max(this.width, this.height),
    );
    bgGrad.addColorStop(0, '#101612');
    bgGrad.addColorStop(1, '#070a08');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    this.drawGround(world);
    this.drawFlats(world, state);
    this.drawBuildingGlows(world);
    this.drawEntities(world, state, dt);
    this.drawParticles();
    this.drawCloudShadows(world);
    this.drawOverlays(state);
    this.drawFloatTexts(dt);

    ctx.restore();

    this.drawAtmosphere(world);
    this.drawWeather(world);
  }

  private updateMill(world: World, dt: number): void {
    // Hitung kecepatan putar kincir: lebih kencang jika ada pekerja yang aktif
    let activeMills = 0;
    for (const id of world.buildingOrder) {
      const b = world.buildings[id];
      if (b && b.defId === 'mill' && b.status === 'aktif' && b.workers.length > 0) {
        activeMills++;
      }
    }
    const speed = activeMills > 0 ? 3.2 : 0.8;
    this.millAngle += dt * speed;
  }

  private updateParticles(world: World, dt: number): void {
    // Asap cerobong memakai titik jangkar dari sprite bangunan agar selalu pas.
    const hour = world.clock.hourOfDay;
    for (const id of world.buildingOrder) {
      const b = world.buildings[id];
      if (!b) continue;

      const sprite = this.art.buildings[b.defId];
      const anchor = this.art.smokeAnchors[b.defId];
      if (!anchor) continue;
      const scale = this.spriteScale(b.defId);
      const center = footprintCenter(b.defId, b.x, b.y);
      const sx = (center.x - center.y) * (TILE_W / 2) - (sprite.width * scale) / 2 + anchor.x * scale;
      const sy = (center.x + center.y) * (TILE_H / 2) - sprite.height * scale + 6 * scale + anchor.y * scale;

      if ((b.defId === 'bakery' || b.defId === 'kitchen') && b.status === 'aktif') {
        if (Math.random() < dt * 4) {
          this.smokeParticles.push({
            x: sx + (Math.random() - 0.5) * 2,
            y: sy,
            vx: 1.5 + (Math.random() - 0.5) * 1.5,
            vy: -7 - Math.random() * 5,
            life: 0,
            maxLife: 2.2 + Math.random() * 1.0,
            size: 1.5,
          });
        }
      } else if (b.defId === 'house' && b.status === 'aktif' && (hour >= 18 || hour < 6)) {
        if (Math.random() < dt * 1.5) {
          this.smokeParticles.push({
            x: sx + (Math.random() - 0.5) * 2,
            y: sy,
            vx: 1 + (Math.random() - 0.5) * 1.2,
            vy: -5 - Math.random() * 3,
            life: 0,
            maxLife: 1.8 + Math.random() * 0.8,
            size: 1.2,
          });
        }
      } else if (b.defId === 'cottage' && b.status === 'aktif' && (hour >= 18 || hour < 6)) {
        if (Math.random() < dt * 1.2) {
          this.smokeParticles.push({
            x: sx + (Math.random() - 0.5) * 2,
            y: sy,
            vx: 1 + (Math.random() - 0.5) * 1.2,
            vy: -4 - Math.random() * 3,
            life: 0,
            maxLife: 1.6 + Math.random() * 0.8,
            size: 1,
          });
        }
      } else if (b.defId === 'woodcutter' && b.status === 'aktif' && hour >= 16 && hour < 20) {
        if (Math.random() < dt * 0.7) {
          this.smokeParticles.push({
            x: sx + (Math.random() - 0.5) * 2,
            y: sy,
            vx: 0.8 + (Math.random() - 0.5),
            vy: -3 - Math.random() * 2,
            life: 0,
            maxLife: 1.5 + Math.random() * 0.6,
            size: 1,
          });
        }
      }
    }

    // Debu konstruksi saat ada tukang yang sedang membangun di dekatnya.
    for (const id of world.buildingOrder) {
      const b = world.buildings[id];
      if (!b || b.status !== 'konstruksi' || isFlatBuilding(b.defId)) continue;
      const busy = world.characterOrder.some((cid) => {
        const c = world.characters[cid];
        return c && c.alive && c.activity === 'membangun' && Math.abs(c.pos.x - b.x) + Math.abs(c.pos.y - b.y) <= 4;
      });
      if (!busy || Math.random() > dt * 5) continue;
      const c = footprintCenter(b.defId, b.x, b.y);
      this.smokeParticles.push({
        x: (c.x - c.y) * (TILE_W / 2) + (Math.random() - 0.5) * 22,
        y: (c.x + c.y) * (TILE_H / 2) + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 6,
        vy: -4 - Math.random() * 4,
        life: 0,
        maxLife: 1 + Math.random() * 0.6,
        size: 1.2,
        color: 'rgba(176, 150, 112, A)',
      });
    }

    // Perbarui partikel asap
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const p = this.smokeParticles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.size += dt * 1.8;
      if (p.life >= p.maxLife) {
        this.smokeParticles.splice(i, 1);
      }
    }

    // Perbarui partikel atmosfer (fireflies / serbuk emas)
    for (const p of this.ambientParticles) {
      p.phase += dt * 2;
      p.x += p.vx * dt + Math.cos(p.phase) * 0.3;
      p.y += p.vy * dt + Math.sin(p.phase) * 0.2;

      // Wrap around world center
      if (p.x < -600) p.x = 600;
      if (p.x > 600) p.x = -600;
      if (p.y < -400) p.y = 400;
      if (p.y > 400) p.y = -400;
    }
  }

  private art2(season: SeasonId): SeasonArt {
    const cached = this.seasonArt.get(season);
    if (cached) return cached;
    const base = this.art;
    const spec: Record<SeasonId, Partial<Record<Terrain | 'tree', [string, number]>>> = {
      semi: {},
      panas: { rumput: ['#e6d25a', 0.12], tanah: ['#e0b870', 0.08] },
      gugur: {
        rumput: ['#c8872a', 0.34],
        hutan: ['#c8742a', 0.34],
        tanah: ['#a8651f', 0.12],
        tree: ['#e0761c', 0.46],
      },
      dingin: {
        rumput: ['#f4f8fc', 0.78],
        hutan: ['#eef4fa', 0.62],
        tanah: ['#e8eef4', 0.55],
        jalan: ['#e6edf4', 0.38],
        air: ['#d4ecf8', 0.3],
        tree: ['#ffffff', 0.6],
      },
    };
    const rules = spec[season];
    const tiles = {} as Record<Terrain, HTMLCanvasElement[]>;
    for (const key of Object.keys(base.tiles) as Terrain[]) {
      const rule = rules[key];
      tiles[key] = rule ? base.tiles[key].map((c) => tintCanvas(c, rule[0], rule[1])) : base.tiles[key];
    }
    const treeRule = rules.tree;
    const tree = treeRule ? base.tree.map((c) => tintCanvas(c, treeRule[0], treeRule[1])) : base.tree;
    const fieldRule: Partial<Record<SeasonId, [string, number]>> = {
      gugur: ['#d89a30', 0.18],
      dingin: ['#f2f6fa', 0.72],
    };
    const fr = fieldRule[season];
    const fields = fr
      ? {
          farm: tintCanvas(base.fields.farm, fr[0], fr[1]),
          orchard: tintCanvas(base.fields.orchard, fr[0], fr[1]),
          garden: tintCanvas(base.fields.garden, fr[0], fr[1]),
        }
      : base.fields;
    const out = { fields, tiles, tree };
    this.seasonArt.set(season, out);
    return out;
  }

  private mapPolygon(world: World): { x: number; y: number }[] {
    const w = world.map.width;
    const h = world.map.height;
    return [
      { x: 0, y: -TILE_H / 2 },
      { x: (w - 1) * (TILE_W / 2) + TILE_W / 2, y: (w - 1) * (TILE_H / 2) },
      { x: (w - h) * (TILE_W / 2), y: (w + h - 2) * (TILE_H / 2) + TILE_H / 2 },
      { x: -(h - 1) * (TILE_W / 2) - TILE_W / 2, y: (h - 1) * (TILE_H / 2) },
    ];
  }

  /**
   * Tepi peta digambar sebagai tebing tanah sehingga permukiman tampak seperti diorama.
   *
   * Tepi ini hanya berubah bila terrain di batas peta berubah, jadi digambar
   * sekali ke kanvas luar layar lalu dipakai ulang. Sebelumnya setiap frame
   * membuat puluhan gradien baru.
   */
  private cliffsFor(world: World): HTMLCanvasElement {
    const W = world.map.width;
    const H = world.map.height;

    // Sidik jari terrain di tepi: perubahan di sini membuat cache basi.
    let signature = `${W}x${H}`;
    for (let x = 0; x < W; x++) signature += world.map.tiles[(H - 1) * W + x].terrain;
    for (let y = 0; y < H; y++) signature += world.map.tiles[y * W + (W - 1)].terrain;

    if (this.cliffCanvas && this.cliffSignature === signature) return this.cliffCanvas;

    const depth = 22;
    const padX = (H - 1) * (TILE_W / 2) + TILE_W;
    const padY = TILE_H;
    const width = Math.ceil((W - 1) * (TILE_W / 2) + TILE_W + padX);
    const height = Math.ceil((W + H - 2) * (TILE_H / 2) + TILE_H * 2 + depth);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return this.cliffCanvas ?? canvas;

    // Offset supaya koordinat dunia (0,0) berada di dalam kanvas.
    const originX = padX;
    const originY = padY;

    const draw = (pts: { x: number; y: number }[], top: string, bottom: string, water: boolean): void => {
      const grad = ctx.createLinearGradient(0, pts[0].y, 0, pts[0].y + depth);
      grad.addColorStop(0, top);
      grad.addColorStop(1, bottom);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fill();
      if (!water) {
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(Math.min(pts[0].x, pts[1].x), pts[0].y + 9, Math.abs(pts[1].x - pts[0].x), 1);
        ctx.fillRect(Math.min(pts[0].x, pts[1].x), pts[0].y + 15, Math.abs(pts[1].x - pts[0].x), 1);
      }
    };

    for (let x = 0; x < W; x++) {
      const t = world.map.tiles[(H - 1) * W + x];
      const sx = (x - (H - 1)) * (TILE_W / 2) + originX;
      const sy = (x + H - 1) * (TILE_H / 2) + originY;
      const water = t.terrain === 'air';
      draw(
        [
          { x: sx - TILE_W / 2, y: sy },
          { x: sx, y: sy + TILE_H / 2 },
          { x: sx, y: sy + TILE_H / 2 + depth },
          { x: sx - TILE_W / 2, y: sy + depth },
        ],
        water ? '#1f5370' : '#6e4c2c',
        water ? '#0f2c3d' : '#2a1b0e',
        water,
      );
    }
    for (let y = 0; y < H; y++) {
      const t = world.map.tiles[y * W + (W - 1)];
      const sx = (W - 1 - y) * (TILE_W / 2) + originX;
      const sy = (W - 1 + y) * (TILE_H / 2) + originY;
      const water = t.terrain === 'air';
      draw(
        [
          { x: sx, y: sy + TILE_H / 2 },
          { x: sx + TILE_W / 2, y: sy },
          { x: sx + TILE_W / 2, y: sy + depth },
          { x: sx, y: sy + TILE_H / 2 + depth },
        ],
        water ? '#174660' : '#573c22',
        water ? '#0b2433' : '#20150a',
        water,
      );
    }

    this.cliffCanvas = canvas;
    this.cliffSignature = signature;
    this.cliffOrigin = { x: originX, y: originY };
    return canvas;
  }

  private viewBounds(): { x0: number; y0: number; x1: number; y1: number } {
    const halfW = this.width / 2 / this.camera.zoom + 48;
    const halfH = this.height / 2 / this.camera.zoom + 64;
    return {
      x0: this.camera.x - halfW,
      y0: this.camera.y - halfH,
      x1: this.camera.x + halfW,
      y1: this.camera.y + halfH,
    };
  }

  private drawGround(world: World): void {
    const { ctx } = this;
    const time = this.animTime;
    const season = this.art2(seasonOf(world).id);
    const view = this.viewBounds();

    const cliffs = this.cliffsFor(world);
    ctx.drawImage(cliffs, -this.cliffOrigin.x, -this.cliffOrigin.y);

    for (let y = 0; y < world.map.height; y++) {
      for (let x = 0; x < world.map.width; x++) {
        const sx = (x - y) * (TILE_W / 2);
        const sy = (x + y) * (TILE_H / 2);
        if (sx < view.x0 || sx > view.x1 || sy < view.y0 || sy > view.y1) continue;
        const tile = world.map.tiles[y * world.map.width + x];
        const variant = Math.abs((x * 7 + y * 13) % 3);
        ctx.drawImage(season.tiles[tile.terrain][variant], sx - TILE_W / 2, sy - TILE_H / 2);

        if (tile.terrain === 'air') {
          const shimmer = Math.sin(time * 2.5 + x * 1.5 + y * 1.8);
          if (shimmer > 0.4) {
            ctx.fillStyle = `rgba(220, 245, 255, ${((shimmer - 0.4) * 0.35).toFixed(2)})`;
            ctx.fillRect(sx - 3 + variant * 2, sy - 1, 6, 1);
          }
        }
      }
    }
  }

  /** Ladang dan alun-alun menempel di tanah, jadi digambar sebelum semua objek bertinggi. */
  private drawFlats(world: World, state: RenderState): void {
    this.currentFields = this.art2(seasonOf(world).id).fields;
    const flats = this.flatBuildings;
    flats.length = 0;
    for (const id of world.buildingOrder) {
      const b = world.buildings[id];
      if (b && isFlatBuilding(b.defId)) flats.push(b);
    }
    flats.sort((a, b) => a.x + a.y - (b.x + b.y));
    for (const b of flats) this.drawBuilding(b, state, 1);
  }

  private drawBuildingGlows(world: World): void {
    const { ctx } = this;
    const hour = world.clock.hourOfDay;
    // Hanya menyalakan cahaya jendela saat petang hingga fajar
    if (hour >= 6 && hour < 17.5) return;

    let intensity = 1;
    if (hour >= 17.5 && hour < 19) intensity = (hour - 17.5) / 1.5;
    else if (hour >= 5 && hour < 6) intensity = 1 - (hour - 5);

    ctx.save();
    ctx.globalAlpha = intensity;
    const size = WINDOW_GLOW.width;
    const radius = size / 2;
    for (const id of world.buildingOrder) {
      const b = world.buildings[id];
      if (!b || b.status === 'konstruksi') continue;

      const center = footprintCenter(b.defId, b.x, b.y);
      const sx = (center.x - center.y) * (TILE_W / 2);
      const sy = (center.x + center.y) * (TILE_H / 2);

      // Pancaran lentera jendela hangat ke tanah.
      ctx.drawImage(WINDOW_GLOW, sx - radius, sy - 10 - radius, size, size);
    }
    ctx.restore();
  }

  private frontDepth(b: Building): number {
    const [w, h] = defSize(b.defId);
    return b.x + w - 1 + (b.y + h - 1) + 0.02;
  }

  private spriteRect(b: Building): { x0: number; y0: number; x1: number; y1: number } {
    const sprite = this.art.buildings[b.defId];
    const scale = this.spriteScale(b.defId);
    const c = footprintCenter(b.defId, b.x, b.y);
    const sx = (c.x - c.y) * (TILE_W / 2);
    const sy = (c.x + c.y) * (TILE_H / 2);
    const w = sprite.width * scale;
    const h = sprite.height * scale;
    return { x0: sx - w / 2, y0: sy - h + 6 * scale, x1: sx + w / 2, y1: sy + 6 * scale };
  }

  private collectFocus(world: World, state: RenderState): void {
    const focus = this.focus;
    focus.length = 0;
    for (const id of world.characterOrder) {
      const c = world.characters[id];
      if (!c || !c.alive) continue;
      if (c.activity === 'tidur' && c.home && world.buildings[c.home]?.status === 'aktif') continue;
      focus.push({
        sx: (c.pos.x - c.pos.y) * (TILE_W / 2),
        sy: (c.pos.x + c.pos.y) * (TILE_H / 2) - 7,
        depth: c.pos.x + c.pos.y,
      });
    }
    const addBuildingFocus = (defId: BuildingId, x: number, y: number): void => {
      const [w, h] = defSize(defId);
      const c = footprintCenter(defId, x, y);
      focus.push({
        sx: (c.x - c.y) * (TILE_W / 2),
        sy: (c.x + c.y) * (TILE_H / 2) - 10,
        depth: x + w - 1 + (y + h - 1) - 0.05,
      });
    };
    if (state.selectedBuildingId) {
      const sel = world.buildings[state.selectedBuildingId];
      if (sel && !isFlatBuilding(sel.defId)) addBuildingFocus(sel.defId, sel.x, sel.y);
    }
    if (state.hoverTile && !state.placeDef && !state.moveDef) {
      const hx = state.hoverTile.x;
      const hy = state.hoverTile.y;
      for (const id of world.buildingOrder) {
        const hb = world.buildings[id];
        if (!hb || isFlatBuilding(hb.defId)) continue;
        const [bw, bh] = defSize(hb.defId);
        if (hx < hb.x || hy < hb.y || hx >= hb.x + bw || hy >= hb.y + bh) continue;
        addBuildingFocus(hb.defId, hb.x, hb.y);
        break;
      }
    }
    const ghost = state.placeDef ?? state.moveDef;
    if (ghost && state.hoverTile && !isFlatBuilding(ghost))
      addBuildingFocus(ghost, state.hoverTile.x, state.hoverTile.y);
  }

  private fadeAlpha(key: string, covered: boolean, dt: number): number {
    const target = covered && this.xray ? 0.5 : 1;
    const current = this.fade.get(key) ?? 1;
    const next = current + (target - current) * Math.min(1, dt * 9);
    this.fade.set(key, next);
    return next;
  }

  private isCovered(rect: { x0: number; y0: number; x1: number; y1: number }, depth: number): boolean {
    for (const f of this.focus) {
      if (f.depth >= depth) continue;
      if (f.sx > rect.x0 + 2 && f.sx < rect.x1 - 2 && f.sy > rect.y0 + 2 && f.sy < rect.y1) return true;
    }
    return false;
  }

  private drawEntities(world: World, state: RenderState, dt: number): void {
    const drawables = this.drawables;
    drawables.length = 0;
    this.collectFocus(world, state);
    const view = this.viewBounds();
    const season = this.art2(seasonOf(world).id);

    for (const id of world.buildingOrder) {
      const b = world.buildings[id];
      if (!b || isFlatBuilding(b.defId)) continue;
      drawables.push({ depth: this.frontDepth(b), kind: 'building', b });
    }

    for (let y = 0; y < world.map.height; y++) {
      for (let x = 0; x < world.map.width; x++) {
        const tile = world.map.tiles[y * world.map.width + x];
        if (tile.terrain !== 'hutan' || tile.forest <= 0) continue;
        const sx = (x - y) * (TILE_W / 2);
        const sy = (x + y) * (TILE_H / 2);
        if (sx < view.x0 || sx > view.x1 || sy < view.y0 || sy > view.y1 + 30) continue;
        drawables.push({ depth: x + y + 0.05, kind: 'tree', x, y, variant: (x * 5 + y * 3) % season.tree.length });
      }
    }

    for (const id of world.characterOrder) {
      const c = world.characters[id];
      if (!c || !c.alive) continue;
      if (c.activity === 'tidur' && c.home) {
        const home = world.buildings[c.home];
        if (home && home.status === 'aktif') continue;
      }
      drawables.push({ depth: c.pos.x + c.pos.y + 0.1, kind: 'char', id: c.id });
    }

    drawables.sort((a, b) => a.depth - b.depth);
    for (const item of drawables) {
      if (item.kind === 'building') {
        const covered = this.isCovered(this.spriteRect(item.b), item.depth);
        this.drawBuilding(item.b, state, this.fadeAlpha(`b:${item.b.id}`, covered, dt));
      } else if (item.kind === 'tree') {
        const tree = season.tree[item.variant];
        const sx = (item.x - item.y) * (TILE_W / 2);
        const sy = (item.x + item.y) * (TILE_H / 2);
        const sway = Math.sin(this.animTime * 1.8 + item.x * 0.7 + item.y * 0.5) * 0.8;
        const rect = { x0: sx - tree.width / 2, y0: sy - tree.height + 6, x1: sx + tree.width / 2, y1: sy + 6 };
        const covered = this.isCovered(rect, item.depth);
        const alpha = this.fadeAlpha(`t:${item.x},${item.y}`, covered, dt);
        if (alpha < 0.999) this.ctx.globalAlpha = alpha;
        this.ctx.drawImage(tree, rect.x0 + sway, rect.y0);
        this.ctx.globalAlpha = 1;
      } else {
        this.drawCharacter(world, item.id, state);
      }
    }
  }

  private drawBuilding(b: Building, state: RenderState, alpha: number): void {
    const { ctx, art } = this;
    const [fw, fh] = defSize(b.defId);
    const center = footprintCenter(b.defId, b.x, b.y);
    const sx = (center.x - center.y) * (TILE_W / 2);
    const sy = (center.x + center.y) * (TILE_H / 2);
    const fieldId = isFieldBuilding(b.defId) ? b.defId : null;
    const isField = fieldId !== null;
    const building = b.status === 'konstruksi';
    const ratio = building ? 1 - b.buildWorkLeft / Math.max(1, b.buildWorkTotal) : 1;

    if (fieldId) {
      ctx.save();
      ctx.globalAlpha = building ? 0.5 + ratio * 0.4 : 1;
      const field = (this.currentFields ?? art.fields)[fieldId];
      for (let dy = 0; dy < fh; dy++) {
        for (let dx = 0; dx < fw; dx++) {
          const tx = (b.x + dx - (b.y + dy)) * (TILE_W / 2);
          const ty = (b.x + dx + (b.y + dy)) * (TILE_H / 2);
          ctx.drawImage(field, tx - TILE_W / 2, ty - TILE_H / 2);
        }
      }
      ctx.restore();
    } else {
      const sprite = art.buildings[b.defId];
      const scale = this.spriteScale(b.defId);
      const drawW = sprite.width * scale;
      const drawH = sprite.height * scale;
      const drawX = sx - drawW / 2;
      const drawY = sy - drawH + 6 * scale;
      ctx.save();
      if (building) {
        // Cetak biru samar, lalu bangunan "naik" dari bawah sesuai progres.
        ctx.globalAlpha = 0.2;
        ctx.drawImage(sprite, drawX, drawY, drawW, drawH);
        const shown = Math.max(0.08, ratio);
        const cutY = drawY + drawH * (1 - shown);
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.rect(drawX - 2, cutY, drawW + 4, drawH + 4);
        ctx.clip();
        ctx.drawImage(sprite, drawX, drawY, drawW, drawH);
        ctx.restore();
        ctx.save();
        // Garis perancah emas di tinggi bangunan saat ini.
        ctx.strokeStyle = 'rgba(247, 223, 136, 0.85)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        ctx.moveTo(drawX + drawW * 0.12, cutY);
        ctx.lineTo(drawX + drawW * 0.88, cutY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(120, 84, 44, 0.9)';
        for (const t of [0.18, 0.82]) {
          ctx.beginPath();
          ctx.moveTo(drawX + drawW * t, sy + 4);
          ctx.lineTo(drawX + drawW * t, cutY);
          ctx.stroke();
        }
      } else {
        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, drawX, drawY, drawW, drawH);
        if (b.defId === 'mill') {
          ctx.save();
          ctx.translate(drawX + art.millHub.x * scale, drawY + art.millHub.y * scale);
          ctx.rotate(this.millAngle);
          ctx.scale(scale, scale);
          ctx.drawImage(art.millSails, -art.millSails.width / 2, -art.millSails.height / 2);
          ctx.restore();
        }
      }
      ctx.restore();
    }

    if (building) {
      const w = 34;
      const x = sx - w / 2;
      const topY = isField
        ? sy - 22
        : sy - art.buildings[b.defId].height * this.spriteScale(b.defId) + 6 * this.spriteScale(b.defId);
      const y = topY - 8;
      ctx.fillStyle = 'rgba(12, 10, 8, 0.85)';
      ctx.fillRect(x - 2, y - 2, w + 4, 8);
      ctx.strokeStyle = '#c9a45c';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 2, y - 2, w + 4, 8);
      const fillW = Math.max(0, Math.round(w * ratio));
      const grad = ctx.createLinearGradient(x, y, x + fillW, y);
      grad.addColorStop(0, '#d4af37');
      grad.addColorStop(1, '#f7df88');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, fillW, 4);
    }

    if (state.selectedBuildingId === b.id) {
      const pulse = 0.8 + Math.sin(this.animTime * 4) * 0.2;
      const fill = `rgba(245, 215, 110, ${(0.16 * pulse).toFixed(2)})`;
      const edge = `rgba(245, 215, 110, ${pulse.toFixed(2)})`;
      ctx.save();
      for (let dy = 0; dy < fh; dy++) {
        for (let dx = 0; dx < fw; dx++) {
          const tx = (b.x + dx - (b.y + dy)) * (TILE_W / 2);
          const ty = (b.x + dx + (b.y + dy)) * (TILE_H / 2);
          this.fillDiamond(tx, ty, fill);
          this.strokeDiamond(tx, ty, edge, 2.5);
        }
      }
      ctx.restore();
    }

    if (!isField && b.workers.length > 0) {
      const startX = sx - (b.workers.length * 5) / 2;
      const dotY = sy - (art.buildings[b.defId].height * this.spriteScale(b.defId) + 2);
      for (let i = 0; i < b.workers.length; i++) {
        ctx.fillStyle = b.status === 'aktif' ? '#8fd65b' : '#a89d87';
        ctx.fillRect(startX + i * 5, dotY, 3, 3);
      }
    }
  }

  private drawCharacter(world: World, characterId: string, state: RenderState): void {
    const { ctx, art } = this;
    const c = world.characters[characterId];
    if (!c) return;

    const sx = (c.pos.x - c.pos.y) * (TILE_W / 2);
    const sy = (c.pos.x + c.pos.y) * (TILE_H / 2);

    // Hitung arah gerak (hadap kiri atau kanan)
    const prev = this.prevCharPos.get(c.id);
    let facing = this.charFacings.get(c.id) ?? 1;
    if (prev) {
      const dx = c.pos.x - prev.x;
      const dy = c.pos.y - prev.y;
      if (dx - dy > 0.01) facing = 1;
      else if (dx - dy < -0.01) facing = -1;
    }
    this.charFacings.set(c.id, facing);
    if (prev) {
      // Objek posisi dipakai ulang agar tidak ada alokasi tiap frame.
      prev.x = c.pos.x;
      prev.y = c.pos.y;
    } else {
      this.prevCharPos.set(c.id, { x: c.pos.x, y: c.pos.y });
    }

    const walking = c.activity === 'berjalan' && c.path.length > 0;
    const bob = walking && Math.floor(this.animTime * 8) % 2 === 0 ? -1 : 0;

    // Bayangan kaki bulat lembut
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const sprites = art.characters[c.sex];
    const sprite = sprites[c.palette % sprites.length];
    ctx.save();
    ctx.translate(sx, sy + bob);
    if (facing === -1) ctx.scale(-1, 1);

    if (c.activity === 'tidur') ctx.globalAlpha = 0.72;
    ctx.drawImage(sprite, -sprite.width / 2, -sprite.height + 2);
    ctx.restore();

    // Lentera kecil di tangan jika berjalan saat malam hari
    const hour = world.clock.hourOfDay;
    if ((hour >= 18.5 || hour < 5.5) && c.activity !== 'tidur') {
      const size = LANTERN_GLOW.width;
      const radius = size / 2;
      ctx.drawImage(LANTERN_GLOW, sx - radius, sy - 6 - radius, size, size);

      ctx.fillStyle = '#ffdf70';
      ctx.fillRect(sx + facing * 4, sy - 7, 2, 2);
    }

    // Sorotan jika penduduk dipilih
    if (state.selectedCharacterId === c.id) {
      const pulseY = Math.sin(this.animTime * 5) * 2;
      ctx.fillStyle = '#f7d668';
      ctx.strokeStyle = '#3a270a';
      ctx.lineWidth = 1;

      // Mahkota / segitiga penanda emas
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy - 24 + pulseY);
      ctx.lineTo(sx + 6, sy - 24 + pulseY);
      ctx.lineTo(sx, sy - 17 + pulseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Balon status / emotikon ekspresi
    if (c.activity === 'tidur') {
      // Zzz melayang
      const zOffset = (this.animTime * 1.5) % 1;
      ctx.fillStyle = `rgba(215, 235, 255, ${(1 - zOffset).toFixed(2)})`;
      ctx.font = 'bold 8px monospace';
      ctx.fillText('z', sx + 5 + zOffset * 2, sy - 14 - zOffset * 8);
      ctx.fillText('Z', sx + 9 + zOffset * 3, sy - 18 - zOffset * 8);
    } else if (c.needs.satiety < 25) {
      // Tanda seru bahaya lapar
      const alertPulse = Math.sin(this.animTime * 6) > 0;
      ctx.fillStyle = alertPulse ? '#e04f44' : '#ff9544';
      ctx.fillRect(sx + 5, sy - 18, 3, 3);
    } else if (c.activity === 'makan') {
      // Simbol roti kecil saat makan
      ctx.fillStyle = '#d48937';
      ctx.fillRect(sx + 5, sy - 18, 3, 2);
      ctx.fillStyle = '#ffe094';
      ctx.fillRect(sx + 6, sy - 19, 1, 1);
    }
  }

  private iconImage(res: string): HTMLImageElement | null {
    const url = (this.art.icons as Record<string, string | undefined>)[res];
    if (!url) return null;
    let img = this.iconImages.get(res);
    if (!img) {
      img = new Image();
      img.src = url;
      this.iconImages.set(res, img);
    }
    return img.complete ? img : null;
  }

  /** Menguras antrian efek visual dari simulasi menjadi teks mengambang dan partikel. */
  private drainFx(world: World): void {
    const queue = world.fx;
    if (!queue || queue.length === 0) return;
    const items: SimFx[] = queue.splice(0, queue.length);
    for (const fx of items) {
      if (fx.x === undefined || fx.y === undefined) continue;
      const sx = (fx.x - fx.y) * (TILE_W / 2);
      const sy = (fx.x + fx.y) * (TILE_H / 2);
      const b = fx.buildingId ? world.buildings[fx.buildingId] : null;
      const top = b && !isFlatBuilding(b.defId) ? this.art.buildings[b.defId].height * this.spriteScale(b.defId) : 18;
      if (fx.kind === 'produce' && fx.resource && fx.amount) {
        const key = `${fx.buildingId}:${fx.resource}`;
        const existing = this.floatTexts.find((t) => t.key === key && t.life < 0.5);
        const colors: Record<string, string> = {
          kayu: '#e0b070',
          gandum: '#f2d45c',
          tepung: '#f4ecd6',
          roti: '#e8a460',
        };
        if (existing) {
          const total = Number(existing.text.replace('+', '')) + fx.amount;
          existing.text = `+${Math.round(total * 10) / 10}`;
        } else {
          this.floatTexts.push({
            x: sx,
            y: sy - top - 6,
            life: 0,
            text: `+${Math.round(fx.amount * 10) / 10}`,
            color: colors[fx.resource] ?? '#ffffff',
            icon: fx.resource,
            key,
          });
        }
      } else if (fx.kind === 'built') {
        this.rings.push({ x: sx, y: sy, life: 0, color: '247, 223, 136' });
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          this.smokeParticles.push({
            x: sx,
            y: sy - 6,
            vx: Math.cos(a) * (10 + Math.random() * 14),
            vy: Math.sin(a) * 6 - 10 - Math.random() * 10,
            life: 0,
            maxLife: 0.9 + Math.random() * 0.5,
            size: 1,
            color: 'rgba(255, 226, 120, A)',
          });
        }
        this.floatTexts.push({
          x: sx,
          y: sy - top - 10,
          life: 0,
          text: 'Selesai!',
          color: '#fff0a8',
          icon: null,
          key: `built:${fx.buildingId}`,
        });
      } else if (fx.kind === 'fire') {
        for (let i = 0; i < 40; i++) {
          this.smokeParticles.push({
            x: sx + (Math.random() - 0.5) * 24,
            y: sy - 4 - Math.random() * 10,
            vx: (Math.random() - 0.5) * 6,
            vy: -14 - Math.random() * 18,
            life: 0,
            maxLife: 1.4 + Math.random() * 1.6,
            size: 1.2,
            color: Math.random() < 0.5 ? 'rgba(255, 120, 40, A)' : 'rgba(70, 60, 55, A)',
          });
        }
      }
    }
  }

  private drawFloatTexts(dt: number): void {
    const { ctx } = this;
    ctx.save();
    ctx.font = 'bold 7px Outfit, sans-serif';
    ctx.textBaseline = 'middle';
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const t = this.floatTexts[i];
      t.life += dt;
      if (t.life > 1.8) {
        this.floatTexts.splice(i, 1);
        continue;
      }
      const alpha = t.life < 1.2 ? 1 : 1 - (t.life - 1.2) / 0.6;
      const y = t.y - t.life * 12;
      ctx.globalAlpha = Math.max(0, alpha);
      const img = t.icon ? this.iconImage(t.icon) : null;
      const textW = ctx.measureText(t.text).width;
      const iconW = img ? 9 : 0;
      let x = t.x - (textW + iconW) / 2;
      if (img) {
        ctx.drawImage(img, x, y - 4.5, 9, 9);
        x += iconW;
      }
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(20, 14, 6, 0.85)';
      ctx.strokeText(t.text, x, y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, x, y);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life > 0.9) {
        this.rings.splice(i, 1);
        continue;
      }
      const k = r.life / 0.9;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = `rgba(${r.color}, 1)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, 10 + k * 40, (10 + k * 40) / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Bayangan awan yang melintas pelan saat siang, dipotong mengikuti bentuk peta. */
  private drawCloudShadows(world: World): void {
    const hour = world.clock.hourOfDay;
    const weather = weatherOf(world);
    if (hour < 7 || hour >= 18 || weather === 'hujan') return;
    const { ctx } = this;
    const poly = this.mapPolygon(world);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
    ctx.closePath();
    ctx.clip();
    const alpha = weather === 'berawan' ? 0.16 : 0.1;
    ctx.save();
    ctx.globalAlpha = alpha;
    const sprite = CLOUD_SHADOW;
    for (let i = 0; i < 5; i++) {
      const x = ((this.animTime * 5 + i * 330) % 1500) - 700;
      const y = -40 + i * 130 + Math.sin(this.animTime * 0.2 + i) * 20 + x * 0.1;
      const rx = 140 + i * 18;
      ctx.drawImage(sprite, x - rx, y - rx * 0.42, rx * 2, rx * 0.84);
    }
    ctx.restore();
  }

  private updateWeather(world: World, dt: number): void {
    const season = seasonOf(world).id;
    const weather: WeatherId = weatherOf(world);
    let kind = 'none';
    let count = 0;
    if (weather === 'hujan') {
      kind = 'rain';
      count = 160;
    } else if (weather === 'salju') {
      kind = 'snow';
      count = 110;
    } else if (season === 'gugur') {
      kind = 'leaf';
      count = 26;
    } else if (season === 'semi' && weather === 'cerah') {
      kind = 'petal';
      count = 16;
    }
    if (kind !== this.weatherKey) {
      this.weatherKey = kind;
      this.weatherParticles = [];
      for (let i = 0; i < count; i++) {
        this.weatherParticles.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: 0,
          vy: 0,
          size: 0.8 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          hue: Math.random(),
        });
      }
    }
    for (const p of this.weatherParticles) {
      p.phase += dt * 2;
      if (kind === 'rain') {
        p.x += dt * 150;
        p.y += dt * (520 + p.size * 120);
      } else if (kind === 'snow') {
        p.x += Math.sin(p.phase) * dt * 22 + dt * 10;
        p.y += dt * (28 + p.size * 16);
      } else {
        p.x += Math.sin(p.phase) * dt * 20 + dt * 24;
        p.y += dt * (16 + p.size * 8);
      }
      if (p.y > this.height + 10) {
        p.y = -10;
        p.x = Math.random() * this.width;
      }
      if (p.x > this.width + 10) p.x = -10;
    }
  }

  private drawWeather(world: World): void {
    if (this.weatherParticles.length === 0) return;
    const { ctx } = this;
    const hour = world.clock.hourOfDay;
    const night = hour >= 20 || hour < 5;
    ctx.save();
    if (this.weatherKey === 'rain') {
      ctx.fillStyle = 'rgba(38, 54, 82, 0.16)';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.strokeStyle = 'rgba(190, 215, 245, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const p of this.weatherParticles) {
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 3, p.y - 9 - p.size * 2);
      }
      ctx.stroke();
    } else if (this.weatherKey === 'snow') {
      ctx.fillStyle = night ? 'rgba(210, 225, 255, 0.75)' : 'rgba(255, 255, 255, 0.9)';
      for (const p of this.weatherParticles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.weatherKey === 'leaf' || this.weatherKey === 'petal') {
      const palette =
        this.weatherKey === 'leaf' ? ['#d9772a', '#b9531f', '#e8a43a'] : ['#f5c6d6', '#fbe3ea', '#f0a9c0'];
      for (const p of this.weatherParticles) {
        ctx.fillStyle = palette[Math.floor(p.hue * palette.length)];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.phase);
        ctx.fillRect(-p.size, -p.size * 0.6, p.size * 2.2, p.size * 1.2);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawParticles(): void {
    const { ctx } = this;

    // Gambar partikel asap mengepul
    for (const p of this.smokeParticles) {
      const progress = p.life / p.maxLife;
      const alpha = (1 - progress) * 0.45;
      ctx.fillStyle = p.color ? p.color.replace('A', alpha.toFixed(2)) : `rgba(205, 195, 185, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawOverlays(state: RenderState): void {
    const { ctx } = this;

    const overlayDef = state.placeDef ?? state.moveDef;
    const overlayValid = state.placeDef ? state.placeValid : state.moveValid;

    if (overlayDef) {
      const tile = state.hoverTile;
      if (tile) {
        const def = BUILDINGS[overlayDef];
        const tiles = footprintTiles(overlayDef, tile.x, tile.y);

        // Sorot seluruh petak lahan yang akan ditempati: hijau jika valid,
        // merah jika bertumpuk / terhalang.
        const validColor = overlayValid ? 'rgba(95, 210, 110, 0.34)' : 'rgba(235, 75, 60, 0.4)';
        const borderColor = overlayValid ? '#72e88a' : '#ff6854';
        for (const t of tiles) {
          const tx = (t.x - t.y) * (TILE_W / 2);
          const ty = (t.x + t.y) * (TILE_H / 2);
          this.fillDiamond(tx, ty, validColor);
          this.strokeDiamond(tx, ty, borderColor, 2);
        }

        const center = footprintCenter(overlayDef, tile.x, tile.y);
        const sx = (center.x - center.y) * (TILE_W / 2);
        const sy = (center.x + center.y) * (TILE_H / 2);

        // Hantu bangunan semi transparan.
        const fieldId = isFieldBuilding(overlayDef) ? overlayDef : null;
        const isRoad = def.road === true;
        ctx.save();
        ctx.globalAlpha = fieldId ? 0.85 : isRoad ? 0.6 : 0.72;
        if (fieldId) {
          const field = this.art.fields[fieldId];
          for (const t of tiles) {
            const tx = (t.x - t.y) * (TILE_W / 2);
            const ty = (t.x + t.y) * (TILE_H / 2);
            ctx.drawImage(field, tx - TILE_W / 2, ty - TILE_H / 2);
          }
        } else if (isRoad) {
          const roadTiles = this.art.tiles.jalan;
          const variant = (tile.x * 7 + tile.y * 13) % roadTiles.length;
          ctx.drawImage(roadTiles[variant], sx - TILE_W / 2, sy - TILE_H / 2);
        } else {
          const sprite = this.art.buildings[overlayDef];
          const scale = this.spriteScale(overlayDef);
          const drawW = sprite.width * scale;
          const drawH = sprite.height * scale;
          ctx.drawImage(sprite, sx - drawW / 2, sy - drawH + 6 * scale, drawW, drawH);
        }
        ctx.restore();
        if (isRoad) this.strokeDiamond(sx, sy, borderColor, 2);
      }
      return;
    }

    if (state.hoverTile) {
      const tile = state.hoverTile;
      const sx = (tile.x - tile.y) * (TILE_W / 2);
      const sy = (tile.x + tile.y) * (TILE_H / 2);
      const hoverPulse = 0.6 + Math.sin(this.animTime * 4) * 0.2;
      this.strokeDiamond(sx, sy, `rgba(245, 235, 180, ${hoverPulse.toFixed(2)})`, 1.5);
    }
  }

  private fillDiamond(cx: number, cy: number, color: string): void {
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - TILE_H / 2);
    ctx.lineTo(cx + TILE_W / 2, cy);
    ctx.lineTo(cx, cy + TILE_H / 2);
    ctx.lineTo(cx - TILE_W / 2, cy);
    ctx.closePath();
    ctx.fill();
  }

  private strokeDiamond(cx: number, cy: number, color: string, width: number): void {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = width / this.camera.zoom;
    ctx.beginPath();
    ctx.moveTo(cx, cy - TILE_H / 2 + 1);
    ctx.lineTo(cx + TILE_W / 2 - 1, cy);
    ctx.lineTo(cx, cy + TILE_H / 2 - 1);
    ctx.lineTo(cx - TILE_W / 2 + 1, cy);
    ctx.closePath();
    ctx.stroke();
  }

  private drawAtmosphere(world: World): void {
    const { ctx } = this;
    const hour = world.clock.hourOfDay + world.clock.minute / 60;

    // 0. Warna musim (multiply) dan cuaca berawan.
    const seasonId = seasonOf(world).id;
    const tint: Partial<Record<SeasonId, string>> = {
      panas: 'rgba(255, 238, 190, 0.22)',
      gugur: 'rgba(255, 214, 160, 0.30)',
      dingin: 'rgba(205, 222, 255, 0.40)',
    };
    const tintColor = tint[seasonId];
    if (tintColor) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = tintColor;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
    if (weatherOf(world) === 'berawan') {
      ctx.fillStyle = 'rgba(90, 100, 118, 0.1)';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 1. Atmosfer Pencahayaan Berdasarkan Siklus Waktu (Subuh, Siang, Senja, Malam)
    if (hour >= 5 && hour < 7.5) {
      // Fajar / Subuh (Cahaya keemasan fajar yang hangat dan lembut)
      const dawnT = (hour - 5) / 2.5;
      const alpha = (1 - dawnT) * 0.25;
      ctx.fillStyle = `rgba(255, 160, 80, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, this.width, this.height);
    } else if (hour >= 17 && hour < 19.5) {
      // Senja / Golden Hour (Gradien oranye senja hingga merah anggur)
      const duskT = (hour - 17) / 2.5;
      const duskGrad = ctx.createLinearGradient(0, 0, 0, this.height);
      duskGrad.addColorStop(0, `rgba(180, 60, 45, ${(duskT * 0.28).toFixed(3)})`);
      duskGrad.addColorStop(1, `rgba(245, 130, 45, ${(duskT * 0.22).toFixed(3)})`);
      ctx.fillStyle = duskGrad;
      ctx.fillRect(0, 0, this.width, this.height);
    } else if (hour >= 19.5 || hour < 5) {
      // Malam Hari (Kegelapan biru indigo royal dengan vignette halus)
      let nightT = 0.52;
      if (hour >= 19.5 && hour < 21) nightT = 0.28 + ((hour - 19.5) / 1.5) * 0.24;
      else if (hour >= 4 && hour < 5) nightT = 0.52 - (hour - 4) * 0.24;

      const nightGrad = ctx.createRadialGradient(
        this.width / 2,
        this.height / 2,
        this.width * 0.25,
        this.width / 2,
        this.height / 2,
        this.width * 0.8,
      );
      nightGrad.addColorStop(0, `rgba(10, 16, 42, ${nightT.toFixed(3)})`);
      nightGrad.addColorStop(1, `rgba(4, 7, 24, ${(nightT + 0.14).toFixed(3)})`);
      ctx.fillStyle = nightGrad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 2. Partikel Atmosfer di Layar (Kunang-kunang di Malam Hari / Serbuk Emas di Siang Hari)
    const isNight = hour >= 18 || hour < 6;
    if (!isNight && (seasonId === 'dingin' || seasonId === 'gugur')) return;
    ctx.save();
    for (const p of this.ambientParticles) {
      // Proyeksikan partikel dunia ke layar kamera
      const screenX = this.width / 2 + (p.x - this.camera.x) * this.camera.zoom;
      const screenY = this.height / 2 + (p.y - this.camera.y) * this.camera.zoom;

      if (screenX < 0 || screenX > this.width || screenY < 0 || screenY > this.height) continue;

      const pulse = 0.4 + Math.sin(this.animTime * 3 + p.phase) * 0.4;
      if (isNight) {
        // Kunang-kunang hijau-kuning lembut yang bercahaya
        const glow = ctx.createRadialGradient(screenX, screenY, 0.5, screenX, screenY, p.size * 3.5);
        glow.addColorStop(0, `rgba(215, 255, 120, ${pulse.toFixed(2)})`);
        glow.addColorStop(1, 'rgba(180, 240, 80, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(screenX, screenY, p.size * 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Serbuk pollen / kelopak emas melayang lembut di siang hari
        ctx.fillStyle = `rgba(255, 240, 180, ${(pulse * 0.35).toFixed(2)})`;
        ctx.fillRect(screenX, screenY, p.size, p.size);
      }
    }
    ctx.restore();
  }
}
