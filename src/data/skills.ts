/** Skill menentukan kualitas pekerjaan karakter. */
export type SkillId = 'farming' | 'milling' | 'baking' | 'woodcutting';

export interface SkillDef {
  id: SkillId;
  nama: string;
  deskripsi: string;
}

export const SKILLS: Record<SkillId, SkillDef> = {
  farming: { id: 'farming', nama: 'Bertani', deskripsi: 'Menentukan hasil ladang.' },
  milling: { id: 'milling', nama: 'Menggiling', deskripsi: 'Menentukan hasil penggilingan.' },
  baking: { id: 'baking', nama: 'Memanggang', deskripsi: 'Menentukan hasil toko roti.' },
  woodcutting: { id: 'woodcutting', nama: 'Menebang', deskripsi: 'Menentukan hasil penebang kayu.' },
};

export const SKILL_IDS = ['farming', 'milling', 'baking', 'woodcutting'] as const;
