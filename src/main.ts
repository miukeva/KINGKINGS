import './styles/index.css';
import { Renderer } from './render/renderer';
import { Simulation } from './sim/simulation';
import { DEFAULT_SEED, newWorld } from './sim/world';
import { createApp } from './ui/app';

const canvas = document.getElementById('game');
if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Canvas #game tidak ditemukan');

const renderer = new Renderer(canvas);
renderer.centerOnVillage();

const sim = new Simulation(newWorld(DEFAULT_SEED), true, 1);
const app = createApp(sim, renderer);

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  app.sim.advance(dt);
  renderer.render(app.sim.world, app.renderState());
  app.tick();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__kk = { app, renderer };
