import type { BuildingId } from '../data/buildings';
import type { Renderer, RenderState } from '../render/renderer';
import { canMoveBuilding, canPlace } from '../sim/construction';
import { notify } from '../sim/journal';
import { Simulation } from '../sim/simulation';
import { DEFAULT_SEED, newWorld } from '../sim/world';

import { createBuildBar } from './buildBar';
import { cancelPlacement, clearTool, type AppContext, type UiState } from './context';
import { installTooltip } from './dom';
import { createHud } from './hud';
import { createLeftPanel } from './leftPanel';
import { createMapControls } from './mapControls';
import { installMapInteraction } from './mapInteraction';
import { renderModals } from './modals';
import { createRightPanel } from './rightPanel';
import { installShortcuts } from './shortcuts';
import { createTopBar } from './topbar';

export interface App extends AppContext {
  renderState(): RenderState;
  tick(): void;
}

function mount(id: string, node: HTMLElement): void {
  const host = document.getElementById(id);
  if (host) host.replaceWith(node);
  else document.getElementById('ui')?.append(node);
}

export function createApp(initialSim: Simulation, renderer: Renderer): App {
  const ui: UiState = {
    hoverTile: null,
    selectedCharId: null,
    selectedBuildingId: null,
    placeDef: null,
    placeReason: '',
    filter: '',
    modal: 'none',
    leftOpen: false,
    rightOpen: false,
    showBuildBar: false,
    constructOpen: false,
    settingsOpen: false,
    tool: null,
    moveBuildingId: null,
    toolReason: '',
  };

  let lastHour = -1;

  const app: App = {
    sim: initialSim,
    renderer,
    ui,
    refresh: () => refresh(),
    feedback: (text, tone = 'info') => {
      notify(app.sim.world, text, tone);
      refresh();
    },
    newGame: (seed) => {
      const value = seed ?? Math.floor(Math.random() * 1_000_000_000);
      app.sim = new Simulation(newWorld(value), true, 1);
      ui.selectedCharId = null;
      ui.selectedBuildingId = null;
      cancelPlacement(ui);
      ui.filter = '';
      ui.leftOpen = false;
      ui.rightOpen = false;
      ui.showBuildBar = false;
      ui.constructOpen = false;
      ui.settingsOpen = false;
      clearTool(ui);
      const search = document.querySelector<HTMLInputElement>('.search-input');
      if (search) search.value = '';
      renderer.centerOnVillage();
      refresh();
    },
    loadSim: (next) => {
      app.sim = next;
      ui.selectedCharId = null;
      ui.selectedBuildingId = null;
      cancelPlacement(ui);
      ui.modal = 'none';
      ui.leftOpen = false;
      ui.rightOpen = false;
      ui.showBuildBar = false;
      ui.constructOpen = false;
      ui.settingsOpen = false;
      clearTool(ui);
      renderer.centerOnVillage();
      refresh();
    },
    renderState: () => {
      const world = app.sim.world;
      let placeValid = true;
      if (ui.placeDef && ui.hoverTile) {
        placeValid = canPlace(world, ui.placeDef, ui.hoverTile.x, ui.hoverTile.y).ok;
      }
      let moveDef: BuildingId | null = null;
      let moveValid = false;
      if (ui.tool === 'move' && ui.moveBuildingId && ui.hoverTile) {
        const moving = world.buildings[ui.moveBuildingId];
        if (moving && (moving.x !== ui.hoverTile.x || moving.y !== ui.hoverTile.y)) {
          moveDef = moving.defId;
          moveValid = canMoveBuilding(world, moving, ui.hoverTile.x, ui.hoverTile.y).ok;
        }
      }
      return {
        hoverTile: ui.hoverTile,
        selectedBuildingId: ui.selectedBuildingId,
        selectedCharacterId: ui.selectedCharId,
        placeDef: ui.placeDef,
        placeValid,
        moveDef,
        moveValid,
      };
    },
    tick: () => {
      const world = app.sim.world;
      topbar.update();
      hud.frame();
      // Peristiwa menunggu keputusan: buka modalnya otomatis.
      if (world.activeEvent && ui.modal !== 'event') {
        ui.modal = 'event';
        refresh();
      } else if (!world.activeEvent && ui.modal === 'event') {
        ui.modal = 'none';
        refresh();
      }
      const hour = Math.floor(world.clock.totalHours);
      if (hour !== lastHour) {
        lastHour = hour;
        refresh();
      }
      const hint = document.getElementById('hint');
      if (hint) {
        const paused = app.sim.paused;
        hint.textContent = world.activeEvent
          ? 'Waktu berhenti — putuskan peristiwa'
          : paused
            ? 'Simulasi dijeda — tekan Spasi untuk memulai'
            : '';
        hint.classList.toggle('visible', paused || !!world.activeEvent);
      }
    },
  };

  const topbar = createTopBar(app);
  const left = createLeftPanel(app);
  const right = createRightPanel(app);
  const buildBar = createBuildBar(app);
  const mapControls = createMapControls(app);
  const hud = createHud(app);
  mount('topbar', topbar.root);
  mount('left-panel', left.root);
  mount('right-panel', right.root);
  mount('build-bar', buildBar.root);
  mount('bottom-dock', mapControls.root);
  installTooltip();

  function refresh(): void {
    document.body.classList.toggle('left-closed', !ui.leftOpen);
    document.body.classList.toggle('right-closed', !ui.rightOpen);
    topbar.update();
    left.update();
    right.update();
    buildBar.update();
    mapControls.update();
    hud.update();
    renderModals(app);
    lastHour = Math.floor(app.sim.world.clock.totalHours);
  }

  installMapInteraction(app, {
    onToolHintChanged: () => mapControls.update(),
    onPlaceHintChanged: () => buildBar.update(),
  });
  installShortcuts(app);

  refresh();
  return app;
}

export { DEFAULT_SEED };
