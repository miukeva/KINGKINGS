import { TILE_H, TILE_W } from './art';

/** Batas zoom terbawah (peta paling jauh). */
export const MIN_ZOOM = 1.45;
/** Batas zoom tertinggi (peta paling dekat). */
export const MAX_ZOOM = 4;
/** Zoom awal kamera. */
export const DEFAULT_ZOOM = 2;

/** Kamera dalam piksel dunia. (x, y) adalah titik yang berada di tengah layar. */
export class Camera {
  x = 0;
  y = 0;
  zoom = DEFAULT_ZOOM;

  constructor(x = 0, y = 0, zoom = DEFAULT_ZOOM) {
    this.x = x;
    this.y = y;
    this.zoom = zoom;
  }

  tileCenter(x: number, y: number): { x: number; y: number } {
    return { x: (x - y) * (TILE_W / 2), y: (x + y) * (TILE_H / 2) };
  }

  clampZoom(): void {
    this.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom));
  }

  /** Kalikan zoom dengan faktor tertentu lalu batasi ke rentang yang valid. */
  zoomBy(factor: number): void {
    this.zoom *= factor;
    this.clampZoom();
  }

  /** Layar (piksel CSS) → tile pecahan. */
  screenToTile(screenX: number, screenY: number, width: number, height: number): { x: number; y: number } {
    const wx = (screenX - width / 2) / this.zoom + this.x;
    const wy = (screenY - height / 2) / this.zoom + this.y;
    const fx = wx / (TILE_W / 2);
    const fy = wy / (TILE_H / 2);
    return { x: Math.round((fy + fx) / 2), y: Math.round((fy - fx) / 2) };
  }

  pan(dx: number, dy: number): void {
    this.x -= dx / this.zoom;
    this.y -= dy / this.zoom;
  }

  centerOnTile(x: number, y: number): void {
    const center = this.tileCenter(x, y);
    this.x = center.x;
    this.y = center.y;
  }
}
