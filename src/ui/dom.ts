export type Child = Node | string | null | undefined | false;

export interface Props {
  class?: string;
  id?: string;
  text?: string;
  title?: string;
  tip?: string;
  attrs?: Record<string, string>;
  dataset?: Record<string, string>;
  style?: Partial<CSSStyleDeclaration>;
  on?: Record<string, (event: Event) => void>;
  disabled?: boolean;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  children: Child[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (props.id) node.id = props.id;
  if (props.class) node.className = props.class;
  if (props.text !== undefined) node.textContent = props.text;
  if (props.title) node.title = props.title;
  if (props.tip) node.dataset.tip = props.tip;
  if (props.attrs) {
    for (const [key, value] of Object.entries(props.attrs)) node.setAttribute(key, value);
  }
  if (props.dataset) Object.assign(node.dataset, props.dataset);
  if (props.style) Object.assign(node.style, props.style);
  if (props.disabled && 'disabled' in node) (node as HTMLButtonElement).disabled = true;
  if (props.on) {
    for (const [event, handler] of Object.entries(props.on)) node.addEventListener(event, handler);
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

/** Ikon piksel dari atlas kanvas. Mengembalikan null jika URL tidak tersedia. */
export function iconEl(url: string | undefined, className = 'icon', alt = ''): HTMLElement | null {
  if (!url) return null;
  return el('img', { class: className, attrs: { src: url, alt } });
}

/** Gambar bangunan/objek 24px untuk kartu dan daftar. */
export function thumbEl(url: string | undefined, className = 'thumb', alt = ''): HTMLElement | null {
  if (!url) return null;
  return el('img', { class: className, attrs: { src: url, alt } });
}

export function bar(value: number, max: number, tone: string): HTMLElement {
  const ratio = max <= 0 ? 0 : Math.max(0, Math.min(1, value / max));
  return el('div', { class: 'bar' }, [
    el('div', {
      class: `bar-fill tone-${tone}`,
      style: { width: `${(ratio * 100).toFixed(1)}%` },
    }),
  ]);
}

export function fmt(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmt1(value: number): string {
  return fmt(value, 1);
}

export function button(
  label: string,
  onClick: (event: Event) => void,
  opts: { class?: string; tip?: string; disabled?: boolean; icon?: string } = {},
): HTMLButtonElement {
  const node = el('button', {
    class: `btn ${opts.class ?? ''}`.trim(),
    tip: opts.tip,
    disabled: opts.disabled,
    on: { click: onClick },
  });
  const img = iconEl(opts.icon, 'btn-icon', '');
  if (img) node.append(img);
  if (label) node.append(el('span', { class: 'btn-label', text: label }));
  return node;
}

export function section(title: string, children: Child[], tip?: string, icon?: string): HTMLElement {
  const titleRow = el('h3', { class: 'section-title', tip }, [
    iconEl(icon, 'section-icon', '') ?? '',
    el('span', { text: title }),
  ]);
  return el('section', { class: 'panel-section' }, [titleRow, ...children]);
}

export function statRow(label: string, value: Child, tip?: string, icon?: string): HTMLElement {
  return el('div', { class: 'stat-row', tip }, [
    el('span', { class: 'stat-label' }, [iconEl(icon, 'stat-icon', '') ?? '', el('span', { text: label })]),
    el('span', { class: 'stat-value' }, [value]),
  ]);
}

/** Tooltip global berbasis delegasi event. */
export function installTooltip(): void {
  const tooltip = document.getElementById('tooltip');
  if (!tooltip) return;
  let current: HTMLElement | null = null;

  document.addEventListener('mousemove', (event) => {
    const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-tip]') ?? null;
    if (target !== current) {
      current = target;
      if (target && target.dataset.tip) {
        tooltip.textContent = target.dataset.tip;
        tooltip.classList.add('visible');
      } else {
        tooltip.classList.remove('visible');
      }
    }
    if (current) {
      const x = Math.min(window.innerWidth - 280, event.clientX + 14);
      const y = Math.min(window.innerHeight - 90, event.clientY + 16);
      tooltip.style.transform = `translate(${x}px, ${y}px)`;
    }
  });

  document.addEventListener('mouseleave', () => {
    tooltip.classList.remove('visible');
    current = null;
  });
}
