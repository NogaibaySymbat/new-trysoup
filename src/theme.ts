import { h } from './dom';

type Theme = 'light' | 'dark';

const KEY = 'theme';
const media = window.matchMedia('(prefers-color-scheme: light)');

function current(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function apply(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach(sync);
}

function sync(btn: HTMLButtonElement): void {
  const next = current() === 'dark' ? 'light' : 'dark';
  btn.setAttribute('aria-label', `Switch to ${next} theme`);
  btn.title = `Switch to ${next} theme`;
}

let maskId = 0;

function sunMoon(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string>) => {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const id = `theme-mask-${++maskId}`;
  const svg = el('svg', { viewBox: '0 0 24 24', width: '20', height: '20', class: 'theme-icon', 'aria-hidden': 'true' });
  const mask = el('mask', { id });
  mask.append(
    el('rect', { x: '0', y: '0', width: '24', height: '24', fill: '#fff' }),
    el('circle', { class: 'theme-icon__cut', cx: '24', cy: '4', r: '7', fill: '#000' }),
  );
  const core = el('circle', { class: 'theme-icon__core', cx: '12', cy: '12', r: '5', fill: 'currentColor', mask: `url(#${id})` });
  const rays = el('g', { class: 'theme-icon__rays', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const x1 = 12 + Math.cos(a) * 8.5;
    const y1 = 12 + Math.sin(a) * 8.5;
    const x2 = 12 + Math.cos(a) * 10.5;
    const y2 = 12 + Math.sin(a) * 10.5;
    rays.append(el('line', { x1: x1.toFixed(2), y1: y1.toFixed(2), x2: x2.toFixed(2), y2: y2.toFixed(2) }));
  }
  const defs = el('defs', {});
  defs.append(mask);
  svg.append(defs, core, rays);
  return svg;
}

export function initTheme(): void {
  media.addEventListener('change', (e) => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(KEY);
    } catch {
    }
    if (!saved) apply(e.matches ? 'light' : 'dark');
  });
}

export function themeToggle(): HTMLButtonElement {
  const btn = h('button', {
    type: 'button',
    class: 'icon-btn theme-toggle',
    'data-theme-toggle': true,
    onclick: () => {
      const next: Theme = current() === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(KEY, next);
      } catch {
      }
      apply(next);
    },
  });
  btn.append(sunMoon());
  sync(btn);
  return btn;
}
