export const HOURS_PER_DAY = 24;
export const START_HOUR = 6;

/** Jam simulasi. totalHours berupa pecahan agar gerakan & kebutuhan halus. */
export class GameClock {
  totalHours: number;

  constructor(day = 1, hour = START_HOUR) {
    this.totalHours = (day - 1) * HOURS_PER_DAY + hour;
  }

  get day(): number {
    return Math.floor(this.totalHours / HOURS_PER_DAY) + 1;
  }

  get hourOfDay(): number {
    return Math.floor(this.totalHours % HOURS_PER_DAY);
  }

  get minute(): number {
    return Math.floor((this.totalHours % 1) * 60);
  }

  advance(hours: number): void {
    this.totalHours += hours;
  }

  /** "Hari 3 · 08:24" */
  format(): string {
    const h = String(this.hourOfDay).padStart(2, '0');
    const m = String(this.minute).padStart(2, '0');
    return `Hari ${this.day} · ${h}:${m}`;
  }
}
