/** Konteks kanvas 2D untuk menggambar bangunan. */
export type Ctx = CanvasRenderingContext2D;

/** Titik pada bidang isometrik, sudah dikonversi ke piksel. */
export interface Pt {
  x: number;
  y: number;
}

/** Titik tambahan pada sprite bangunan (asap, porositif mill). */
export interface SpriteMeta {
  smoke?: { x: number; y: number };
  millHub?: { x: number; y: number };
}

/** Sprite bangunan siap gambar beserta metadata tambahan. */
export interface BuildingSprite {
  canvas: HTMLCanvasElement;
  meta: SpriteMeta;
}
