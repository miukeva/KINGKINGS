import { clearTool, type AppContext } from './context';
import { el, iconEl } from './dom';

export interface MapControls {
  root: HTMLElement;
  update(): void;
}

/** Dermaga bawah: speed dial Konstruksi berisi Bangun, Move, dan Hapus. */
export function createMapControls(app: AppContext): MapControls {
  const ui = app.ui;

  const dialItem = (icon: string, label: string, tip: string, onClick: () => void): HTMLButtonElement => {
    const node = el('button', { class: 'dial-item dial-item-wide', tip }, [
      iconEl(icon, 'dial-item-icon', ''),
      el('span', { class: 'dial-item-label', text: label }),
    ]);
    node.addEventListener('click', onClick);
    return node;
  };

  const closeTool = (): void => clearTool(ui);

  const buildItem = dialItem(app.renderer.art.icons.build, 'Bangun', 'Buka daftar bangunan (B)', () => {
    ui.showBuildBar = true;
    closeTool();
    ui.constructOpen = false;
    app.refresh();
  });

  const moveItem = dialItem(app.renderer.art.icons.move, 'Move', 'Pindahkan bangunan yang sudah ada', () => {
    ui.showBuildBar = false;
    ui.placeDef = null;
    ui.placeReason = '';
    ui.constructOpen = false;
    if (ui.tool === 'move') {
      closeTool();
    } else {
      ui.tool = 'move';
      ui.moveBuildingId = null;
      ui.toolReason = 'Klik bangunan yang ingin dipindahkan. ESC batal.';
      ui.selectedBuildingId = null;
      ui.selectedCharId = null;
    }
    app.refresh();
  });

  const deleteItem = dialItem(app.renderer.art.icons.trash, 'Hapus', 'Bongkar bangunan atau jalan desa', () => {
    ui.showBuildBar = false;
    ui.placeDef = null;
    ui.placeReason = '';
    ui.constructOpen = false;
    if (ui.tool === 'delete') {
      closeTool();
    } else {
      ui.tool = 'delete';
      ui.moveBuildingId = null;
      ui.toolReason = 'Klik bangunan atau jalan desa untuk dibongkar. ESC selesai.';
      ui.selectedBuildingId = null;
      ui.selectedCharId = null;
    }
    app.refresh();
  });

  const dial = el('div', { class: 'speed-dial construct-dial' }, [buildItem, moveItem, deleteItem]);

  const trigger = el(
    'button',
    {
      class: 'dock-btn build-toggle-btn',
      tip: 'Buka menu konstruksi: Bangun, Move, Hapus',
    },
    [iconEl(app.renderer.art.icons.build, 'dock-icon', ''), el('span', { class: 'dock-label', text: 'Konstruksi' })],
  );
  trigger.addEventListener('click', () => {
    ui.constructOpen = !ui.constructOpen;
    if (ui.constructOpen) closeTool();
    if (!ui.constructOpen && ui.showBuildBar && ui.placeDef) {
      ui.placeDef = null;
      ui.placeReason = '';
    }
    app.refresh();
  });

  const toolHint = el('div', { class: 'tool-hint' });

  const root = el('div', { id: 'bottom-dock', class: 'bottom-dock' }, [toolHint, dial, trigger]);

  function update(): void {
    const toolActive = ui.tool !== null;
    trigger.classList.toggle('active', ui.showBuildBar || toolActive);
    dial.classList.toggle('open', ui.constructOpen);
    buildItem.classList.toggle('active', ui.showBuildBar);
    moveItem.classList.toggle('active', ui.tool === 'move');
    deleteItem.classList.toggle('active', ui.tool === 'delete');

    if (toolActive) {
      const fallback =
        ui.tool === 'move'
          ? 'Klik bangunan yang ingin dipindahkan, lalu klik tile kosong. ESC batal.'
          : 'Klik bangunan atau jalan desa untuk dibongkar. ESC selesai.';
      const text = ui.toolReason || fallback;
      if (toolHint.textContent !== text) toolHint.textContent = text;
      toolHint.classList.add('visible');
      toolHint.classList.toggle('danger', ui.tool === 'delete');
    } else {
      toolHint.textContent = '';
      toolHint.classList.remove('visible', 'danger');
    }
  }

  update();
  return { root, update };
}
