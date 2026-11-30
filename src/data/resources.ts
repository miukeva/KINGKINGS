/** Definisi sumber daya. Semua nilai gameplay ada di data, bukan di sistem. */
export type ResourceId = 'kayu' | 'gandum' | 'tepung' | 'roti';

export interface ResourceDef {
  id: ResourceId;
  nama: string;
  deskripsi: string;
  warna: string;
}

export const RESOURCES: Record<ResourceId, ResourceDef> = {
  kayu: {
    id: 'kayu',
    nama: 'Kayu',
    warna: '#a9773f',
    deskripsi: 'Bahan bangunan dari hutan. Dibutuhkan untuk setiap konstruksi.',
  },
  gandum: {
    id: 'gandum',
    nama: 'Gandum',
    warna: '#d9b64a',
    deskripsi: 'Hasil ladang. Digiling menjadi tepung, atau dimakan mentah saat roti habis.',
  },
  tepung: {
    id: 'tepung',
    nama: 'Tepung',
    warna: '#e6dcc2',
    deskripsi: 'Gandum giling. Bahan baku roti di toko roti.',
  },
  roti: {
    id: 'roti',
    nama: 'Roti',
    warna: '#c98a4b',
    deskripsi: 'Makanan pokok penduduk. Satu roti mengenyangkan satu orang.',
  },
};

export const RESOURCE_IDS = ['kayu', 'gandum', 'tepung', 'roti'] as const;
