/**
 * Sifat kepribadian. Efeknya nyata dan dapat diamati:
 * - workMul mengubah kecepatan kerja
 * - loyaltyBias menggeser loyalitas harian
 * - learnMul mengubah kecepatan peningkatan skill
 */
export type TraitId = 'rajin' | 'malas' | 'setia' | 'ambisius' | 'dermawan' | 'cerdas';

export interface TraitDef {
  id: TraitId;
  nama: string;
  deskripsi: string;
  workMul: number;
  loyaltyBias: number;
  learnMul: number;
}

export const TRAITS: Record<TraitId, TraitDef> = {
  rajin: {
    id: 'rajin',
    nama: 'Rajin',
    deskripsi: 'Bekerja 12% lebih cepat dan lebih cepat menguasai keterampilan.',
    workMul: 0.12,
    loyaltyBias: 0.5,
    learnMul: 0.1,
  },
  malas: {
    id: 'malas',
    nama: 'Malas',
    deskripsi: 'Bekerja 12% lebih lambat dan loyalitasnya mudah menurun.',
    workMul: -0.12,
    loyaltyBias: -1,
    learnMul: -0.1,
  },
  setia: {
    id: 'setia',
    nama: 'Setia',
    deskripsi: 'Loyalitasnya perlahan naik meski keadaan sulit.',
    workMul: 0,
    loyaltyBias: 1,
    learnMul: 0,
  },
  ambisius: {
    id: 'ambisius',
    nama: 'Ambisius',
    deskripsi: 'Ingin lebih dari posisinya sekarang; loyalitas sulit dipertahankan.',
    workMul: 0.05,
    loyaltyBias: -0.6,
    learnMul: 0.05,
  },
  dermawan: {
    id: 'dermawan',
    nama: 'Dermawan',
    deskripsi: 'Mudah puas dengan kehidupannya dan disukai lingkungannya.',
    workMul: 0,
    loyaltyBias: 0.6,
    learnMul: 0,
  },
  cerdas: {
    id: 'cerdas',
    nama: 'Cerdas',
    deskripsi: 'Belajar keterampilan 30% lebih cepat.',
    workMul: 0,
    loyaltyBias: 0,
    learnMul: 0.3,
  },
};

export const TRAIT_IDS = ['rajin', 'malas', 'setia', 'ambisius', 'dermawan', 'cerdas'] as const;
