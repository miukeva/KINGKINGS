/** Konteks kanvas 2D yang dipakai seluruh penggambar ikon. */
export type Ctx = CanvasRenderingContext2D;

/** Fungsi menggambar satu ikon ke kanvas 20x20. */
export type Drawer = (ctx: Ctx) => void;

/**
 * Ikon antarmuka bergaya pixel-art abad pertengahan.
 *
 * Semua ikon digambar secara prosedural pada kanvas 20x20 dengan satu bahasa
 * visual: garis luar gelap 1px, dua sampai tiga tingkat warna, dan siluet yang
 * tetap terbaca pada ukuran 14-18px. Tidak ada gambar yang diunduh atau
 * dihasilkan model — semuanya deterministik dan ikut tema permainan.
 */
export type IconId =
  | 'kayu'
  | 'gandum'
  | 'tepung'
  | 'roti'
  | 'population'
  | 'satisfaction'
  | 'food'
  | 'storage'
  | 'time'
  | 'pause'
  | 'play'
  | 'speed'
  | 'chronicle'
  | 'save'
  | 'load'
  | 'trash'
  | 'export'
  | 'import'
  | 'help'
  | 'map'
  | 'build'
  | 'center'
  | 'zoomIn'
  | 'zoomOut'
  | 'close'
  | 'search'
  | 'filterAll'
  | 'filterWork'
  | 'filterIdle'
  | 'filterHungry'
  | 'housing'
  | 'pangan'
  | 'industri'
  | 'penyimpanan'
  | 'sipil'
  | 'satiety'
  | 'energy'
  | 'health'
  | 'loyalty'
  | 'male'
  | 'female'
  | 'idle'
  | 'walk'
  | 'work'
  | 'sleep'
  | 'info'
  | 'good'
  | 'warn'
  | 'bad'
  | 'alert'
  | 'farming'
  | 'milling'
  | 'baking'
  | 'woodcutting'
  | 'bed'
  | 'worker'
  | 'road'
  | 'crown'
  | 'water'
  | 'sun'
  | 'moon'
  | 'economy'
  | 'kesejahteraan'
  | 'kematian'
  | 'umum'
  | 'arrowRight'
  | 'money'
  | 'settings'
  | 'move';
