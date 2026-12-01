import type { Company, Highlight, Link, Project } from './data';
import { h, icon, type IconName } from './dom';
import { statusInfo } from './status';
import { themeToggle } from './theme';

export const projectHref = (id: string): string => `#/projects/${encodeURIComponent(id)}`;

export function statusBadge(status: string, note?: string): HTMLElement {
  const info = statusInfo(status);
  return h(
    'span',
    { class: 'status', 'data-tone': info.tone },
    h('span', { class: 'status__badge', title: info.hint || undefined },
      h('span', { class: 'status__dot', 'aria-hidden': 'true' }),
      h('span', { dir: info.tone === 'unknown' ? 'auto' : undefined }, info.label),
    ),
    note ? h('span', { class: 'status__note', dir: 'auto' }, note) : null,
  );
}

export function dataLink(link: Link, className = 'data-link'): HTMLElement {
  if (!link.href) return h('span', { class: `${className} is-disabled`, dir: 'auto' }, link.label);
  const external = !link.href.startsWith('mailto:');
  return h(
    'a',
    {
      class: className,
      href: link.href,
      target: external ? '_blank' : undefined,
      rel: external ? 'noopener noreferrer' : undefined,
      dir: 'auto',
    },
    link.label,
    external ? icon('arrowUpRight', 14) : null,
  );
}

export function header(company: Company, projects: Project[]): HTMLElement {
  const navLink = (href: string, label: string) =>
    h('a', {
      class: 'nav-link',
      href,
      'data-spy': href.startsWith('#') && !href.startsWith('#/') ? href.slice(1) : undefined,
    }, label);

  return h(
    'header',
    { class: 'site-header' },
    h('div', { class: 'container site-header__inner' },
      h('a', { class: 'brand', href: '#/' },
        h('span', { class: 'brand__name', dir: 'auto' }, company.name),
      ),
      h('nav', { class: 'site-nav', 'aria-label': 'Main' },
        projects.length ? navLink('#projects', 'Projects') : null,
        company.about.length ? navLink('#about', 'About') : null,
        company.email || company.links.length ? navLink('#contact', 'Contact') : null,
        themeToggle(),
      ),
    ),
  );
}

let headerObserver: IntersectionObserver | undefined;

export function initHeader(): void {
  const bar = document.querySelector<HTMLElement>('.site-header');
  if (!bar) return;
  const onScroll = () => bar.toggleAttribute('data-scrolled', window.scrollY > 8);
  onScroll();
  window.removeEventListener('scroll', scrollHandler);
  scrollHandler = onScroll;
  window.addEventListener('scroll', scrollHandler, { passive: true });

  headerObserver?.disconnect();
  const links = [...bar.querySelectorAll<HTMLAnchorElement>('[data-spy]')];
  const sections = links
    .map((a) => document.getElementById(a.dataset.spy!))
    .filter((s): s is HTMLElement => s !== null);
  if (!sections.length) return;

  const hero = document.querySelector<HTMLElement>('.hero');
  if (hero) sections.unshift(hero);

  headerObserver = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        for (const a of links) {
          if (a.dataset.spy === e.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        }

      }
    },

    { rootMargin: '-20% 0px -75% 0px' },
  );
  sections.forEach((s) => headerObserver!.observe(s));
}

let scrollHandler: () => void = () => {};

export function footer(company: Company): HTMLElement {
  const year = new Date().getFullYear();
  return h(
    'footer',
    { class: 'site-footer' },
    h('div', { class: 'container site-footer__inner' },
      h('p', { class: 'site-footer__legal' }, `© ${year} `, h('span', { dir: 'auto' }, company.name)),
      h('button', {
        type: 'button',
        class: 'site-footer__top',
        onclick: () => {
          window.scrollTo({ top: 0 });
          document.querySelector<HTMLElement>('.brand')?.focus({ preventScroll: true });
        },
      }, 'Back to top', icon('arrowUp', 14)),
    ),
  );
}

const CATEGORY_ICONS: [RegExp, IconName][] = [
  [/secur|privacy|safety|protect/i, 'shield'],
  [/research|science|paper|lab/i, 'flask'],
  [/desktop|app|mobile|ui/i, 'monitor'],
  [/cloud|service|server|api|host/i, 'cloud'],
  [/develop|tool|cli|sdk|library|code/i, 'terminal'],
  [/doc|guide|learn|educat/i, 'book'],
  [/model|hardware|gpu|chip|device/i, 'chip'],
];

export function categoryIcon(category: string | undefined, size = 20): SVGSVGElement {
  const match = category ? CATEGORY_ICONS.find(([re]) => re.test(category)) : undefined;
  return icon(match ? match[1] : 'cube', size);
}

export function setFavicon(name: string): void {
  const letter = Array.from(name.trim())[0]?.toUpperCase() ?? '';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
    `<rect width="32" height="32" fill="#c0512d"/>` +
    `<text x="16" y="22" font-family="monospace" font-size="18" font-weight="700" fill="#fff" text-anchor="middle">${escapeXml(letter)}</text>` +
    `</svg>`;
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (link) link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function escapeXml(s: string): string {
  return s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export const KIND_LABEL: Record<string, string> = {
  site: 'Website',
  docs: 'Docs',
  github: 'Source code',
  download: 'Download',
  paper: 'Paper',
  video: 'Video',
  community: 'Community',
  social: 'Social',
};

export function copyButton(text: string, label: string): HTMLButtonElement {
  const idle = () => [icon('copy', 14), h('span', {}, 'Copy')];
  const btn = h('button', { type: 'button', class: 'copy-key', 'aria-label': label }, ...idle());
  btn.addEventListener('click', async () => {
    const ok = await copyText(text);
    btn.dataset.state = ok ? 'copied' : 'failed';
    btn.replaceChildren(icon(ok ? 'check' : 'copy', 14), h('span', { 'aria-live': 'polite' }, ok ? 'Copied' : 'Select and copy'));
    window.setTimeout(() => {
      delete btn.dataset.state;
      btn.replaceChildren(...idle());
    }, 1800);
  });
  return btn;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = h('textarea', { class: 'sr-only', readonly: true });
    area.value = text;
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

export function readout(items: Highlight[], compact = false): HTMLElement {
  return h('dl', { class: `readout${compact ? ' readout--compact' : ''}` },
    items.map((s, i) =>
      h('div', { class: 'readout__row' },
        h('span', { class: 'readout__idx', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
        h('dt', { class: 'readout__label', dir: 'auto' }, s.label ?? s.value ?? ''),
        h('span', { class: 'readout__leader', 'aria-hidden': 'true' }),
        s.label && s.value ? h('dd', { class: 'readout__value', dir: 'auto' }, s.value) : null,
      ),
    ),
  );
}
