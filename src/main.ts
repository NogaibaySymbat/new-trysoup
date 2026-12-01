import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/motion.css';
import './styles/home.css';
import './styles/project.css';

import { loadSite, type Site } from './data';
import { h } from './dom';
import { initHeader, setFavicon } from './components';
import { initTheme } from './theme';
import { renderHome } from './views/home';
import { renderProject } from './views/project';

const app = document.getElementById('app')!;
let currentKey: string | null = null;

function swap(nodes: HTMLElement[], animate: boolean, after: () => void): void {
  app.replaceChildren(...nodes);
  after();
  initHeader();
  if (animate) app.querySelector('main')?.classList.add('page-enter');
}

function route(site: Site): void {
  const hash = location.hash;
  const match = /^#\/projects\/(.+)$/.exec(hash);
  const first = currentKey === null;

  if (match) {
    const id = safeDecode(match[1]);
    const project = site.projects.find((p) => p.id === id);
    currentKey = `project:${id}`;
    document.title = project ? `${project.name} · ${site.company.name}` : site.company.name;
    swap(renderProject(site, project), !first, () => window.scrollTo({ top: 0, behavior: 'instant' }));
    return;
  }

  const anchor = hash.startsWith('#') && !hash.startsWith('#/') ? hash.slice(1) : '';
  const scrollToAnchor = () => {
    const target = anchor ? document.getElementById(anchor) : null;

    if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: first ? 'instant' : 'smooth' }));
    else if (!anchor) window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (currentKey === 'home') {
    scrollToAnchor();
    return;
  }

  const fromProject = currentKey?.startsWith('project:') ? currentKey.slice(8) : '';
  currentKey = 'home';
  document.title = site.company.tagline ? `${site.company.name} — ${site.company.tagline}` : site.company.name;
  swap(renderHome(site), !first, () => {
    const card = fromProject && !anchor
      ? document.querySelector<HTMLElement>(`[data-id="${CSS.escape(fromProject)}"]`)
      : null;
    if (!card) return scrollToAnchor();
    card.scrollIntoView({ block: 'center', behavior: 'instant' });
    card.querySelector<HTMLElement>('.card__link')?.focus({ preventScroll: true });
  });
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

async function start(): Promise<void> {
  history.scrollRestoration = 'manual';
  initTheme();
  try {
    const site = await loadSite();
    setFavicon(site.company.name);
    route(site);
    window.addEventListener('hashchange', () => route(site));
  } catch (err) {
    console.warn(err);
    app.replaceChildren(
      h('main', { id: 'main', class: 'boot' },
        h('p', { class: 'boot-text' }, 'The site content could not be loaded. Please try again later.'),
      ),
    );
  }
}

void start();
