import type { ResourceId } from './resources';
import type { SkillId } from './skills';

/** Definisi bangunan dan resep produksi. Data-driven, tanpa hardcode di sistem. */
export type BuildingId =
  | 'house'
  | 'cottage'
  | 'longhouse'
  | 'manor'
  | 'farm'
  | 'orchard'
  | 'garden'
  | 'mill'
  | 'bakery'
  | 'kitchen'
  | 'smokehouse'
  | 'woodcutter'
  | 'sawmill'
  | 'workshop'
  | 'storehouse'
  | 'granary'
  | 'silo'
  | 'cellar'
  | 'well'
  | 'plaza'
  | 'chapel'
  | 'market'
  | 'watchtower'
  | 'road';

export type BuildingCategory = 'hunian' | 'pangan' | 'industri' | 'penyimpanan' | 'sipil' | 'infrastruktur';

export interface BuildingCategoryDef {
  id: BuildingCategory;
  nama: string;
  deskripsi: string;
}

export const BUILDING_CATEGORIES: BuildingCategoryDef[] = [
  { id: 'hunian', nama: 'Hunian', deskripsi: 'Tempat tinggal warga. Menambah kasur dan kepuasan hidup.' },
  { id: 'pangan', nama: 'Pangan', deskripsi: 'Ladang dan dapur yang menjaga persediaan makanan permukiman.' },
  { id: 'industri', nama: 'Industri', deskripsi: 'Mengolah bahan mentah dari hutan dan ladang.' },
  { id: 'penyimpanan', nama: 'Penyimpanan', deskripsi: 'Menambah kapasitas lumbung bersama.' },
  { id: 'sipil', nama: 'Sipil', deskripsi: 'Fasilitas umum yang menaikkan kepuasan seluruh warga.' },
  { id: 'infrastruktur', nama: 'Infrastruktur', deskripsi: 'Jalan desa yang mempercepat perjalanan warga.' },
];

/** Jenis bangunan yang digambar sebagai petak lahan, bukan rumah. */
export type FieldBuildingId = Extract<BuildingId, 'farm' | 'orchard' | 'garden'>;

export const FIELD_BUILDING_IDS: readonly FieldBuildingId[] = ['farm', 'orchard', 'garden'];

export function isFieldBuilding(id: BuildingId): id is FieldBuildingId {
  return (FIELD_BUILDING_IDS as readonly BuildingId[]).includes(id);
}

/**
 * Bangunan "rata": tidak punya tinggi yang menutupi tetangga (ladang, alun-alun).
 * Digambar di lapisan tanah dan tidak butuh jarak kosong dari bangunan lain.
 */
export function isFlatBuilding(id: BuildingId): boolean {
  return BUILDINGS[id].flat === true || BUILDINGS[id].road === true;
}

export interface Recipe {
  inputs?: Partial<Record<ResourceId, number>>;
  outputs: Partial<Record<ResourceId, number>>;
  /** Batch resep yang diselesaikan per 1 jam-kerja efektif. */
  perWorkerHour: number;
  skill: SkillId;
  requiresForest?: boolean;
}

export interface BuildingDef {
  id: BuildingId;
  nama: string;
  deskripsi: string;
  category: BuildingCategory;
  /** Luas lahan yang ditempati, dalam petak tile: [lebar, tinggi]. */
  size: [number, number];
  biaya: Partial<Record<ResourceId, number>>;
  /** Biaya koin yang dibayar dari kas kerajaan. */
  biayaUang: number;
  /** Jam-kerja yang dibutuhkan untuk menyelesaikan konstruksi. */
  buildHours: number;
  /** Slot pekerja. */
  workers: number;
  beds?: number;
  storage?: number;
  /** Tambahan kepuasan global saat bangunan aktif. */
  comfort?: number;
  recipe?: Recipe;
  warna: string;
  /** Petak lahan (ladang, kebun, sawah) yang digambar sebagai permukaan tile. */
  field?: boolean;
  /** Jalan: bukan bangunan, langsung mengubah terrain tile menjadi jalan. */
  road?: boolean;
  /** Bangunan rata (ladang, alun-alun): digambar di lapisan tanah. */
  flat?: boolean;
  /** Pasar: membuka perdagangan beli/jual dengan koin. */
  trade?: boolean;
  /** Pertahanan terhadap perampok dan bencana (Menara Jaga). */
  defense?: number;
}

export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  house: {
    id: 'house',
    nama: 'Rumah',
    size: [1, 1],
    deskripsi: 'Menampung 4 penduduk. Tanpa rumah, penduduk kurang puas dan tidur di tanah.',
    category: 'hunian',
    biaya: { kayu: 40 },
    biayaUang: 30,
    buildHours: 22,
    workers: 0,
    beds: 4,
    warna: '#c8a06a',
  },
  cottage: {
    id: 'cottage',
    nama: 'Pondok',
    size: [1, 1],
    deskripsi: 'Rumah kecil beratap jerami untuk 2 penduduk. Murah dan cepat dibangun.',
    category: 'hunian',
    biaya: { kayu: 22 },
    biayaUang: 16,
    buildHours: 12,
    workers: 0,
    beds: 2,
    warna: '#d8b47a',
  },
  longhouse: {
    id: 'longhouse',
    nama: 'Rumah Panjang',
    size: [2, 2],
    deskripsi: 'Balai kayu memanjang untuk 6 penduduk. Cocok bagi keluarga besar dan kerabat.',
    category: 'hunian',
    biaya: { kayu: 58 },
    biayaUang: 44,
    buildHours: 28,
    workers: 0,
    beds: 6,
    warna: '#c58f58',
  },
  manor: {
    id: 'manor',
    nama: 'Rumah Gedong',
    size: [3, 3],
    deskripsi: 'Rumah bangsawan dua lantai untuk 8 penduduk. Menambah kenyamanan permukiman.',
    category: 'hunian',
    biaya: { kayu: 92 },
    biayaUang: 78,
    buildHours: 44,
    workers: 0,
    beds: 8,
    comfort: 2,
    warna: '#d9c39a',
  },
  farm: {
    id: 'farm',
    nama: 'Ladang',
    size: [2, 2],
    deskripsi: 'Menghasilkan gandum. Membutuhkan 2 petani dan lahan terbuka.',
    category: 'pangan',
    biaya: { kayu: 12 },
    biayaUang: 10,
    buildHours: 8,
    workers: 2,
    recipe: { outputs: { gandum: 1 }, perWorkerHour: 1.55, skill: 'farming' },
    warna: '#b9a24a',
    field: true,
    flat: true,
  },
  orchard: {
    id: 'orchard',
    nama: 'Kebun Gandum',
    size: [2, 2],
    deskripsi: 'Lahan kecil dengan hasil panen stabil. Cukup 1 petani, tidak perlu dekat hutan.',
    category: 'pangan',
    biaya: { kayu: 18 },
    biayaUang: 14,
    buildHours: 10,
    workers: 1,
    recipe: { outputs: { gandum: 1 }, perWorkerHour: 1.1, skill: 'farming' },
    warna: '#8aa94c',
    field: true,
    flat: true,
  },
  garden: {
    id: 'garden',
    nama: 'Kebun Sayur',
    size: [1, 1],
    deskripsi: 'Petak sayur dan gandum cepat panen. Satu petani sudah cukup mengurusnya.',
    category: 'pangan',
    biaya: { kayu: 14 },
    biayaUang: 12,
    buildHours: 7,
    workers: 1,
    recipe: { outputs: { gandum: 1 }, perWorkerHour: 1.25, skill: 'farming' },
    warna: '#7fae4d',
    field: true,
    flat: true,
  },
  mill: {
    id: 'mill',
    nama: 'Penggilingan',
    size: [2, 2],
    deskripsi: 'Mengubah 2 gandum menjadi 1 tepung. Membutuhkan 1 pekerja.',
    category: 'pangan',
    biaya: { kayu: 32 },
    biayaUang: 26,
    buildHours: 18,
    workers: 1,
    recipe: { inputs: { gandum: 2 }, outputs: { tepung: 1 }, perWorkerHour: 0.9, skill: 'milling' },
    warna: '#b9b09a',
  },
  bakery: {
    id: 'bakery',
    nama: 'Toko Roti',
    size: [2, 2],
    deskripsi: 'Mengubah 1 tepung menjadi 2 roti. Membutuhkan 1 pembuat roti.',
    category: 'pangan',
    biaya: { kayu: 28 },
    biayaUang: 22,
    buildHours: 16,
    workers: 1,
    recipe: { inputs: { tepung: 1 }, outputs: { roti: 2 }, perWorkerHour: 1.05, skill: 'baking' },
    warna: '#c78b52',
  },
  kitchen: {
    id: 'kitchen',
    nama: 'Dapur Umum',
    size: [2, 2],
    deskripsi: 'Mengolah 2 gandum menjadi 1 roti. Cadangan pangan saat tepung menipis.',
    category: 'pangan',
    biaya: { kayu: 26 },
    biayaUang: 20,
    buildHours: 14,
    workers: 1,
    recipe: { inputs: { gandum: 2 }, outputs: { roti: 1 }, perWorkerHour: 0.85, skill: 'baking' },
    warna: '#b8a487',
  },
  smokehouse: {
    id: 'smokehouse',
    nama: 'Rumah Asap',
    size: [2, 2],
    deskripsi: 'Mengasap 2 gandum menjadi 2 roti tahan lama. Butuh 1 juru masak.',
    category: 'pangan',
    biaya: { kayu: 34 },
    biayaUang: 26,
    buildHours: 17,
    workers: 1,
    recipe: { inputs: { gandum: 2 }, outputs: { roti: 2 }, perWorkerHour: 0.8, skill: 'baking' },
    warna: '#9a7a5a',
  },
  woodcutter: {
    id: 'woodcutter',
    nama: 'Penebang Kayu',
    size: [1, 1],
    deskripsi: 'Menebang hutan di sekitar bangunan dan menghasilkan kayu.',
    category: 'industri',
    biaya: { kayu: 15 },
    biayaUang: 12,
    buildHours: 7,
    workers: 1,
    recipe: { outputs: { kayu: 1 }, perWorkerHour: 1.35, skill: 'woodcutting', requiresForest: true },
    warna: '#7f6a4a',
  },
  sawmill: {
    id: 'sawmill',
    nama: 'Penggergajian',
    size: [2, 2],
    deskripsi: 'Menggergaji hutan sekitar menjadi kayu lebih cepat. Membutuhkan 2 pekerja.',
    category: 'industri',
    biaya: { kayu: 42 },
    biayaUang: 34,
    buildHours: 19,
    workers: 2,
    recipe: { outputs: { kayu: 1 }, perWorkerHour: 1.05, skill: 'woodcutting', requiresForest: true },
    warna: '#8c7048',
  },
  workshop: {
    id: 'workshop',
    nama: 'Bengkel Kayu',
    size: [2, 2],
    deskripsi: 'Merangkai sisa tebangan menjadi balok kayu tanpa perlu hutan. Butuh 2 pekerja.',
    category: 'industri',
    biaya: { kayu: 36 },
    biayaUang: 28,
    buildHours: 16,
    workers: 2,
    recipe: { outputs: { kayu: 1 }, perWorkerHour: 0.5, skill: 'woodcutting' },
    warna: '#9b7b52',
  },
  storehouse: {
    id: 'storehouse',
    nama: 'Gudang',
    size: [2, 2],
    deskripsi: 'Menambah 260 kapasitas penyimpanan seluruh sumber daya.',
    category: 'penyimpanan',
    biaya: { kayu: 45 },
    biayaUang: 36,
    buildHours: 15,
    workers: 0,
    storage: 260,
    warna: '#9a8460',
  },
  granary: {
    id: 'granary',
    nama: 'Lumbung Padi',
    size: [1, 1],
    deskripsi: 'Lumbung kayu terangkat untuk 140 unit simpanan tambahan.',
    category: 'penyimpanan',
    biaya: { kayu: 24 },
    biayaUang: 20,
    buildHours: 10,
    workers: 0,
    storage: 140,
    warna: '#b08a52',
  },
  silo: {
    id: 'silo',
    nama: 'Silo',
    size: [1, 1],
    deskripsi: 'Menara penyimpanan tinggi untuk 200 unit tambahan. Kuat dan tahan cuaca.',
    category: 'penyimpanan',
    biaya: { kayu: 52 },
    biayaUang: 42,
    buildHours: 20,
    workers: 0,
    storage: 200,
    warna: '#b6a273',
  },
  cellar: {
    id: 'cellar',
    nama: 'Gudang Bawah Tanah',
    size: [1, 1],
    deskripsi: 'Gudang sejuk di bawah tanah untuk 160 unit simpanan dan sedikit kenyamanan.',
    category: 'penyimpanan',
    biaya: { kayu: 30 },
    biayaUang: 24,
    buildHours: 12,
    workers: 0,
    storage: 160,
    comfort: 1,
    warna: '#8f7a5c',
  },
  well: {
    id: 'well',
    nama: 'Sumur Desa',
    size: [1, 1],
    deskripsi: 'Sumber air bersih bersama. Setiap sumur aktif menambah kepuasan seluruh warga.',
    category: 'sipil',
    biaya: { kayu: 16 },
    biayaUang: 12,
    buildHours: 6,
    workers: 0,
    comfort: 4,
    warna: '#8fa3ad',
  },
  plaza: {
    id: 'plaza',
    nama: 'Alun-alun',
    size: [2, 2],
    deskripsi: 'Lapangan batu tempat warga berkumpul. Menambah 6 kenyamanan permukiman.',
    category: 'sipil',
    biaya: { kayu: 42 },
    biayaUang: 34,
    buildHours: 16,
    workers: 0,
    comfort: 6,
    warna: '#a9a18c',
    flat: true,
  },
  chapel: {
    id: 'chapel',
    nama: 'Kapel',
    size: [2, 2],
    deskripsi: 'Rumah ibadah kecil dengan menara lonceng. Menambah 8 kenyamanan seluruh warga.',
    category: 'sipil',
    biaya: { kayu: 65 },
    biayaUang: 52,
    buildHours: 30,
    workers: 0,
    comfort: 8,
    warna: '#c8c2b0',
  },
  market: {
    id: 'market',
    nama: 'Pasar',
    size: [2, 2],
    deskripsi:
      'Kios beratap kain berwarna. Buka perdagangan: beli bahan yang kurang, jual kelebihan hasil bumi demi koin.',
    category: 'sipil',
    biaya: { kayu: 50 },
    biayaUang: 44,
    buildHours: 20,
    workers: 0,
    comfort: 2,
    trade: true,
    warna: '#c76a4a',
  },
  watchtower: {
    id: 'watchtower',
    nama: 'Menara Jaga',
    size: [1, 1],
    deskripsi: 'Menara kayu tinggi. Mengurangi kerugian akibat perampok dan membantu memadamkan kebakaran.',
    category: 'sipil',
    biaya: { kayu: 48 },
    biayaUang: 40,
    buildHours: 18,
    workers: 0,
    comfort: 1,
    defense: 1,
    warna: '#8a6a44',
  },
  road: {
    id: 'road',
    nama: 'Jalan Desa',
    size: [1, 1],
    deskripsi: 'Petak jalan batu yang mempercepat perjalanan warga. Dibangun langsung di atas rumput atau tanah.',
    category: 'infrastruktur',
    biaya: { kayu: 1 },
    biayaUang: 2,
    buildHours: 0,
    workers: 0,
    warna: '#b09468',
    road: true,
  },
};

export const BUILDING_IDS: BuildingId[] = [
  'house',
  'cottage',
  'longhouse',
  'manor',
  'farm',
  'orchard',
  'garden',
  'mill',
  'bakery',
  'kitchen',
  'smokehouse',
  'woodcutter',
  'sawmill',
  'workshop',
  'storehouse',
  'granary',
  'silo',
  'cellar',
  'well',
  'plaza',
  'chapel',
  'market',
  'watchtower',
  'road',
];

/** Pintasan papan tombol untuk setiap bangunan, urut sesuai BUILDING_IDS. */
export const BUILDING_HOTKEYS = [
  'Q',
  'W',
  'E',
  'R',
  'T',
  'Y',
  'U',
  'I',
  'O',
  'P',
  'A',
  'S',
  'D',
  'F',
  'G',
  'H',
  'J',
  'K',
  'L',
  'Z',
  'X',
  'N',
  '4',
  'V',
] as const;

/** Kapasitas penyimpanan dasar tanpa gudang. */
export const BASE_STORAGE = 150;
