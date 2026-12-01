import type { Project, Site } from '../data';
import { h, icon } from '../dom';
import { KIND_LABEL, categoryIcon, copyButton, dataLink, footer, header, projectHref, readout, statusBadge } from '../components';
import { sortProjects, statusCounts, statusInfo } from '../status';

const GLANCE_LIMIT = 6;

export function renderHome(site: Site): HTMLElement[] {
  const projects = sortProjects(site.projects);
  const byId = new Map(site.projects.map((p) => [p.id, p]));
  return [
    header(site.company, projects),
    h(
      'main',
      { id: 'main', tabindex: '-1' },
      hero(site, projects),
      projects.length ? projectsSection(projects, byId) : null,
      site.company.about.length ? about(site) : null,
      site.company.email || site.company.links.length ? contact(site) : null,
    ),
    footer(site.company),
  ];
}

function hero(site: Site, projects: Project[]): HTMLElement {
  const { company } = site;
  const usable = projects.filter((p) => statusInfo(p.status).tone === 'ok').length;
  const primaryLink = company.links.find((l) => l.href && (l.kind === 'github' || l.kind === 'site'));

  return h(
    'section',
    { class: 'hero', 'aria-labelledby': 'hero-title' },
    h('div', { class: 'hero__glow', 'aria-hidden': 'true' }),
    h('div', { class: 'hero__orb', 'aria-hidden': 'true' }),
    h(
      'div',
      { class: 'container hero__grid' },
      h(
        'div',
        { class: 'hero__copy' },
        h('p', { class: 'hero__company', dir: 'auto' }, company.name),
        h('h1', { id: 'hero-title', class: `hero__title${titleSize(company.tagline ?? company.name)}`, dir: 'auto' },
          company.tagline ?? company.name,
        ),
        h(
          'div',
          { class: 'hero__actions' },
          projects.length
            ? h('a', { class: 'key key--accent', href: '#projects' },
                projects.length === 1 ? 'See the project' : `See all ${projects.length} projects`,
                icon('arrowDown', 16),
              )
            : null,
          primaryLink ? dataLink(primaryLink, 'key key--ghost') : null,
        ),
      ),
      projects.length ? glance(projects, usable) : null,
    ),
  );
}

function titleSize(text: string): string {
  const len = Array.from(text).length;
  if (len > 110) return ' hero__title--xl';
  if (len > 55) return ' hero__title--long';
  return '';
}

function glance(projects: Project[], usable: number): HTMLElement {
  const shown = projects.slice(0, GLANCE_LIMIT);
  const rest = projects.length - shown.length;
  const counts = statusCounts(projects);

  return h(
    'aside',
    { class: 'glance', 'aria-labelledby': 'glance-title' },
    h('div', { class: 'glance__head' },
      h('span', { class: 'glance__leds', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
      h('h2', { id: 'glance-title', class: 'glance__title' }, 'At a glance'),
      h('p', { class: 'glance__count' },
        h('span', { class: 'live-dot', 'aria-hidden': 'true' }),
        h('strong', {}, `${usable} of ${projects.length}`),
        ' ready to use',
      ),
    ),
    h('div', { class: 'glance__bar', role: 'img', 'aria-label': counts.map((c) => `${c.count} ${c.info.label}`).join(', ') },
      counts.map((c) => h('span', { 'data-tone': c.info.tone, style: `flex-grow: ${c.count}` })),
    ),
    h(
      'ol',
      { class: 'glance__list', role: 'list' },
      shown.map((p, i) =>
        h('li', { style: `--i: ${i}`, 'data-tone': statusInfo(p.status).tone },
          h('a', { class: 'glance__row', href: projectHref(p.id) },
            h('span', { class: 'glance__num', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
            h('span', { class: 'glance__text' },
              h('span', { class: 'glance__name', dir: 'auto' }, p.name),
              p.tagline ?? p.summary ? h('span', { class: 'glance__tagline', dir: 'auto' }, p.tagline ?? p.summary) : null,
            ),
            statusBadge(p.status),
          ),
        ),
      ),
    ),
    rest > 0
      ? h('a', { class: 'glance__more', href: '#projects' }, `and ${rest} more below`, icon('arrowDown', 14))
      : null,
  );
}

function projectsSection(projects: Project[], byId: Map<string, Project>): HTMLElement {
  const counts = statusCounts(projects);
  const children = new Map<string, Project[]>();
  for (const p of projects) {
    if (p.parent && p.parent !== p.id && byId.has(p.parent)) {
      children.set(p.parent, [...(children.get(p.parent) ?? []), p]);
    }
  }

  const grid = h('ul', { class: 'cards', role: 'list' },
    projects.map((p) => card(p, byId, children.get(p.id) ?? [])),
  );
  spotlight(grid);
  const empty = h('p', { class: 'cards-empty', hidden: true }, 'No projects match. ', h('button', { type: 'button', class: 'text-btn', 'data-reset': true }, 'Show all'));
  const live = h('p', { class: 'sr-only', 'aria-live': 'polite' });

  return h(
    'section',
    { id: 'projects', class: 'section', 'aria-labelledby': 'projects-title' },
    h(
      'div',
      { class: 'container' },
      h('div', { class: 'section__head' },
        h('p', { class: 'eyebrow eyebrow--mono' }, 'Projects'),
        h('h2', { id: 'projects-title', class: 'section__title' }, 'What each project does, and whether you can use it today'),
      ),
      filters(counts, projects.length, grid, empty, live),
      grid,
      empty,
      live,
    ),
  );
}

function filters(
  counts: ReturnType<typeof statusCounts>,
  total: number,
  grid: HTMLElement,
  empty: HTMLElement,
  live: HTMLElement,
): HTMLElement {
  let query = '';
  let status = '';

  const shown = h('p', { class: 'toolbar__count', 'aria-hidden': 'true' }, `Showing all ${total}`);

  const apply = () => {
    const q = query.trim().toLocaleLowerCase();
    let visible = 0;
    for (const li of grid.children as HTMLCollectionOf<HTMLElement>) {
      const match = (!status || li.dataset.status === status) && (!q || (li.dataset.search ?? '').includes(q));
      const wasHidden = li.hidden;
      li.hidden = !match;
      if (match && wasHidden) {
        li.classList.remove('is-entering');
        void li.offsetWidth;
        li.classList.add('is-entering');
      }
      if (match) visible++;
    }
    empty.hidden = visible > 0;
    const message = visible === total ? `Showing all ${total}` : `Showing ${visible} of ${total}`;
    live.textContent = `${message} projects`;
    shown.textContent = message;
  };

  const options: StatusOption[] = [
    { value: '', label: 'All projects', count: total, tone: '' },
    ...counts.map(({ info, count }) => ({ value: info.key, label: info.label, count, tone: info.tone })),
  ];
  const picker = statusFilter(options, (value) => {
    status = value;
    apply();
  });

  const input = h('input', {
    type: 'search',
    class: 'search__input',
    placeholder: 'Search by name, purpose or tag',
    'aria-label': 'Search projects',
    autocomplete: 'off',
    oninput: (e: Event) => {
      query = (e.target as HTMLInputElement).value;
      apply();
    },
  });

  empty.querySelector('[data-reset]')?.addEventListener('click', () => {
    query = '';
    input.value = '';
    picker.reset();
  });

  return h('div', { class: 'toolbar' },
    h('label', { class: 'search' }, icon('search', 16), input),
    picker.el,
    shown,
  );
}

interface StatusOption {
  value: string;
  label: string;
  count: number;
  tone: string;
}

function statusFilter(options: StatusOption[], onChange: (value: string) => void) {
  let selected = 0;
  const rowId = 'status-options';

  const mark = h('span', { class: 'filter__mark', 'aria-hidden': 'true' });
  const current = h('span', { class: 'filter__value', dir: 'auto' });
  const button = h('button', {
    type: 'button',
    class: 'filter__button',
    'aria-expanded': 'false',
    'aria-controls': rowId,
  }, mark, h('span', { class: 'sr-only' }, 'Filter by status: '), current, icon('chevronRight', 16));

  const chips = options.map((o, i) =>
    h('button', {
      type: 'button',
      class: 'filter__chip',
      style: `--i: ${i}`,
      'data-tone': o.tone || undefined,
      'aria-pressed': 'false',
      onclick: () => choose(i),
    },
      h('span', { class: 'status__dot', 'aria-hidden': 'true' }),
      h('span', { dir: 'auto' }, o.label),
      h('span', { class: 'filter__count' }, String(o.count)),
    ),
  );
  const row = h('div', { class: 'filter__options', id: rowId, role: 'group', 'aria-label': 'Status', hidden: true }, chips);
  const el = h('div', { class: 'filter' }, button, row);

  const render = () => {
    const o = options[selected];
    current.textContent = o.label;
    mark.replaceChildren(o.tone ? h('span', { class: 'status__dot' }) : icon('filter', 16));
    if (o.tone) el.dataset.tone = o.tone;
    else delete el.dataset.tone;
    chips.forEach((c, i) => c.setAttribute('aria-pressed', String(i === selected)));
  };

  const isOpen = () => !row.hidden;
  const open = () => {
    row.hidden = false;
    el.dataset.open = '';
    button.setAttribute('aria-expanded', 'true');
  };
  const close = (focusButton = false) => {
    row.hidden = true;
    delete el.dataset.open;
    button.setAttribute('aria-expanded', 'false');
    if (focusButton) button.focus({ preventScroll: true });
  };

  const choose = (i: number) => {
    if (i === selected) return;
    selected = i;
    render();
    onChange(options[i].value);
  };

  button.addEventListener('click', () => (isOpen() ? close() : open()));
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      e.preventDefault();
      close(true);
    }
  });

  render();
  return {
    el,
    reset: () => {
      if (selected !== 0) choose(0);
    },
  };
}

function card(p: Project, byId: Map<string, Project>, kids: Project[]): HTMLElement {
  const parent = p.parent && p.parent !== p.id ? byId.get(p.parent) : undefined;
  const search = [p.name, p.tagline, p.summary, p.category, p.audience, ...p.tags].filter(Boolean).join(' ').toLocaleLowerCase();
  const titleId = `card-${p.id}`;

  const media = h('span', { class: 'card__tile', 'aria-hidden': 'true' },
    p.image
      ? h('img', {
          class: 'card__image',
          src: p.image,
          alt: '',
          width: 32,
          height: 32,
          decoding: 'async',
          onerror: (e: Event) => (e.target as HTMLElement).replaceWith(categoryIcon(p.category)),
        })
      : categoryIcon(p.category),
  );

  const meta = [
    p.category ? h('span', { dir: 'auto' }, p.category) : null,
    parent ? h('span', {}, 'Part of ', h('a', { class: 'card__rel', href: projectHref(parent.id), dir: 'auto' }, parent.name)) : null,
    kids.length ? h('span', {}, 'Includes ', ...joinLinks(kids)) : null,
  ].filter(Boolean) as HTMLElement[];

  return h(
    'li',
    {
      class: `card${p.featured ? ' card--featured' : ''}`,
      'data-id': p.id,
      'data-status': p.status,
      'data-search': search,
      'data-tone': statusInfo(p.status).tone,
    },
    h('article', { class: 'card__inner', 'aria-labelledby': titleId },
      h('div', { class: 'card__top' }, statusBadge(p.status, p.statusNote), media),
      h('h3', { class: 'card__title', id: titleId },
        h('a', { class: 'card__link', href: projectHref(p.id), dir: 'auto' }, p.name),
      ),
      p.tagline ? h('p', { class: 'card__tagline', dir: 'auto' }, p.tagline) : null,
      p.summary ? h('p', { class: 'card__summary', dir: 'auto' }, p.summary) : null,
      p.featured && p.highlights.length ? readout(p.highlights.slice(0, 3), true) : null,
      p.audience
        ? h('p', { class: 'card__audience' }, h('span', { class: 'card__label' }, 'For'), h('span', { dir: 'auto' }, p.audience))
        : null,
      h('div', { class: 'card__foot' },
        meta.length ? h('p', { class: 'card__meta' }, meta) : h('span'),
        h('span', { class: 'card__more', 'aria-hidden': 'true' }, 'Details', icon('arrowRight', 14)),
      ),
    ),
  );
}

function spotlight(grid: HTMLElement): void {
  if (!window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
  grid.addEventListener('pointermove', (e) => {
    const card = (e.target as Element).closest<HTMLElement>('.card__inner');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
}

function joinLinks(items: Project[]): (HTMLElement | string)[] {
  return items.flatMap((k, i) => [
    i ? ', ' : '',
    h('a', { class: 'card__rel', href: projectHref(k.id), dir: 'auto' }, k.name),
  ]);
}

function about(site: Site): HTMLElement {
  const { company } = site;
  return h(
    'section',
    { id: 'about', class: 'section', 'aria-labelledby': 'about-title' },
    h('div', { class: 'container about' },
      h('div', { class: 'section__head' },
        h('p', { class: 'eyebrow eyebrow--mono' }, 'About'),
        h('h2', { id: 'about-title', class: 'about__title', dir: 'auto' }, company.name),
      ),
      h('ol', { class: 'about__doc', role: 'list' },
        company.about.map((para, i) =>
          h('li', { class: 'about__para' },
            h('span', { class: 'about__mark', 'aria-hidden': 'true' }, `§ ${String(i + 1).padStart(2, '0')}`),
            h('p', { dir: 'auto' }, para),
          ),
        ),
      ),
    ),
  );
}

function contact(site: Site): HTMLElement {
  const { company } = site;
  const total = company.links.length + (company.email ? 1 : 0);
  let n = 0;
  const num = () => h('span', { class: 'cboard__num', 'aria-hidden': 'true' }, String(++n).padStart(2, '0'));

  const rows: HTMLElement[] = [];
  if (company.email) {
    rows.push(h('li', { class: 'cboard__row' },
      num(),
      h('a', { class: 'cboard__main', href: `mailto:${company.email}` },
        h('span', { class: 'cboard__label' }, company.email),
        h('span', { class: 'cboard__kind' }, 'Email'),
      ),
      copyButton(company.email, 'Copy email address'),
    ));
  }
  for (const l of company.links) {
    const kind = h('span', { class: 'cboard__kind' }, KIND_LABEL[l.kind] ?? 'Link');
    rows.push(h('li', { class: 'cboard__row' },
      num(),
      l.href
        ? h('a', { class: 'cboard__main', href: l.href, target: '_blank', rel: 'noopener noreferrer' },
            h('span', { class: 'cboard__label', dir: 'auto' }, l.label),
            kind,
          )
        : h('span', { class: 'cboard__main is-disabled' }, h('span', { class: 'cboard__label', dir: 'auto' }, l.label), kind),
      l.href ? icon('arrowRight', 16) : h('span'),
    ));
  }

  return h(
    'section',
    { id: 'contact', class: 'section', 'aria-labelledby': 'contact-title' },
    h('div', { class: 'container' },
      h('div', { class: 'cboard' },
        h('div', { class: 'cboard__head' },
          h('span', { class: 'glance__leds', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
          h('span', { class: 'cboard__tag' }, 'Contact'),
          total
            ? h('span', { class: 'cboard__count' },
                h('span', { class: 'live-dot', 'aria-hidden': 'true' }),
                `${total} ${total === 1 ? 'way' : 'ways'} to reach the team`,
              )
            : null,
        ),
        h('div', { class: 'cboard__body' },
          h('div', { class: 'cboard__intro' },
            h('h2', { id: 'contact-title', class: 'cboard__title' }, 'Questions or ideas? Get in touch.'),
            h('p', { class: 'cboard__lead' }, 'Write to the team directly, or follow along on the channels.'),
          ),
          rows.length ? h('ol', { class: 'cboard__list', role: 'list' }, rows) : null,
        ),
      ),
    ),
  );
}
