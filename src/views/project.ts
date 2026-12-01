import type { Link, Project, Site } from '../data';
import { h, icon } from '../dom';
import { KIND_LABEL, copyButton, dataLink, footer, header, projectHref, readout, statusBadge } from '../components';
import { sortProjects, statusInfo } from '../status';

const PRIMARY_KINDS = ['site', 'download', 'docs', 'github'];

export function renderProject(site: Site, project: Project | undefined): HTMLElement[] {
  return [
    header(site.company, site.projects),
    h('main', { id: 'main', tabindex: '-1' }, project ? page(site, project) : notFound(site)),
    footer(site.company),
  ];
}

function page(site: Site, p: Project): HTMLElement[] {
  const byId = new Map(site.projects.map((x) => [x.id, x]));
  const parent = p.parent && p.parent !== p.id ? byId.get(p.parent) : undefined;
  const children = sortProjects(site.projects.filter((x) => x.parent === p.id && x.id !== p.id));
  const others = sortProjects(site.projects.filter((x) => x.id !== p.id && x.id !== parent?.id && !children.includes(x)));

  return [
    intro(site, p, parent),
    p.highlights.length ? highlights(p) : null,
    p.features.length ? features(p) : null,
    p.description.length ? description(p) : null,
    p.links.length ? links(p.links) : null,
    parent || children.length || others.length ? more(site, parent, children, others) : null,
  ].filter((x): x is HTMLElement => x !== null);
}

function intro(site: Site, p: Project, parent: Project | undefined): HTMLElement {
  const primary = PRIMARY_KINDS.map((k) => p.links.find((l) => l.kind === k && l.href)).find(Boolean);
  const github = p.links.find((l) => l.kind === 'github' && l.href && l !== primary);

  return h('section', { class: 'p-intro', 'aria-labelledby': 'project-title' },
    h('div', { class: 'hero__glow', 'aria-hidden': 'true' }),
    h('div', { class: 'container' },
      h('nav', { class: 'crumbs', 'aria-label': 'Breadcrumb' },
        h('ol', { role: 'list' },
          h('li', {}, h('a', { href: '#/' }, 'All projects')),
          parent ? h('li', {}, h('a', { href: projectHref(parent.id), dir: 'auto' }, parent.name)) : null,
          h('li', { 'aria-current': 'page' }, h('span', { dir: 'auto' }, p.name)),
        ),
      ),
      h('div', { class: 'p-intro__grid' },
        h('div', { class: 'p-intro__copy' },
          p.image
            ? h('div', { class: 'p-logo' },
                h('img', {
                  src: p.image,
                  alt: `${p.name} logo`,
                  width: 56,
                  height: 56,
                  decoding: 'async',
                  onerror: (e: Event) => (e.target as HTMLElement).parentElement?.remove(),
                }),
              )
            : null,
          h('div', { class: 'p-intro__status' },
            statusBadge(p.status, p.statusNote),
            p.featured ? h('span', { class: 'flag' }, 'Featured') : null,
          ),
          h('h1', { id: 'project-title', class: 'p-title', dir: 'auto' }, p.name),
          p.tagline ? h('p', { class: 'p-tagline', dir: 'auto' }, p.tagline) : null,
          p.summary ? h('p', { class: 'p-summary', dir: 'auto' }, p.summary) : null,
          primary || github
            ? h('div', { class: 'hero__actions' },
                primary ? dataLink(primary, 'key key--accent') : null,
                github ? dataLink(github, 'key key--ghost') : null,
              )
            : null,
          p.install ? install(p.install) : null,
        ),
        facts(site, p, parent),
      ),
    ),
  );
}

function facts(site: Site, p: Project, parent: Project | undefined): HTMLElement {
  const info = statusInfo(p.status);
  const children = site.projects.filter((x) => x.parent === p.id && x.id !== p.id);

  const row = (label: string, value: Node | string | (Node | string)[] | undefined | null, wide = false) =>
    value === undefined || value === null || (Array.isArray(value) && !value.length)
      ? null
      : h('div', { class: `facts__row${wide ? ' facts__row--wide' : ''}` }, h('dt', {}, label), h('dd', {}, value));

  return h('aside', { class: 'facts', 'aria-label': 'Key facts' },
    h('dl', { class: 'facts__list' }, pairUp(
      row('Can I use it?', h('span', { 'data-tone': info.tone, class: 'facts__status' },
        h('span', { class: 'status__dot', 'aria-hidden': 'true' }),
        h('span', { dir: 'auto' }, info.hint || info.label),
      ), true),
      row('Who it is for', p.audience ? h('span', { dir: 'auto' }, p.audience) : undefined, true),
      row('Category', p.category ? h('span', { dir: 'auto' }, p.category) : undefined),
      row('Part of', parent
        ? h('a', { class: 'inline-link', href: projectHref(parent.id), dir: 'auto' }, parent.name)
        : p.parent && p.parent !== p.id ? h('span', { class: 'mono', dir: 'auto' }, p.parent) : undefined),
      row('Includes', children.flatMap((c, i) => [
        i ? ', ' : '',
        h('a', { class: 'inline-link', href: projectHref(c.id), dir: 'auto' }, c.name),
      ]), true),
      row('License', p.license ? h('span', { class: 'mono', dir: 'auto' }, p.license) : undefined),
      row('Updated', p.updated ? formatDate(p.updated) : undefined),
      row('Tags', p.tags.length
        ? h('ul', { class: 'tags', role: 'list' }, p.tags.map((t) => h('li', { class: 'tag', dir: 'auto' }, t)))
        : undefined, true),
      row('Project ID', h('span', { class: 'mono' }, p.id)),
    )),
  );
}

function pairUp(...rows: (HTMLElement | null)[]): HTMLElement[] {
  const list = rows.filter((r): r is HTMLElement => r !== null);
  let run: HTMLElement[] = [];
  const flush = () => {
    if (run.length % 2) run[run.length - 1].classList.add('facts__row--wide');
    run = [];
  };
  for (const r of list) {
    if (r.classList.contains('facts__row--wide')) flush();
    else run.push(r);
  }
  flush();
  return list;
}

function install(command: string): HTMLElement {
  return h('div', { class: 'install' },
    h('p', { class: 'install__label' }, 'Install'),
    h('div', { class: 'install__box' },
      h('code', { class: 'install__cmd' }, h('span', { class: 'install__prompt', 'aria-hidden': 'true' }, '$'), command),
      copyButton(command, 'Copy install command'),
    ),
  );
}

function section(id: string, eyebrow: string, title: string, split: boolean, ...body: (HTMLElement | null)[]): HTMLElement {
  const head = h('div', { class: 'section__head' },
    h('p', { class: 'eyebrow eyebrow--mono' }, eyebrow),
    h('h2', { class: 'section__title', id: `${id}-title` }, title),
  );
  return h('section', { class: `section${split ? ' section--split' : ''}`, 'aria-labelledby': `${id}-title` },
    h('div', { class: 'container' },
      split ? h('div', { class: 'split' }, head, h('div', { class: 'split__body' }, ...body)) : [head, ...body],
    ),
  );
}

function highlights(p: Project): HTMLElement {
  return h('section', { class: 'p-stats', 'aria-labelledby': 'numbers-title' },
    h('div', { class: 'container' },
      h('p', { class: 'eyebrow eyebrow--mono', id: 'numbers-title' }, 'Key numbers'),
      readout(p.highlights),
    ),
  );
}

function features(p: Project): HTMLElement {
  return section('features', 'What it does', 'What you can do with it', false,
    h('ol', { class: 'features', role: 'list' },
      p.features.map((f, i) =>
        h('li', { class: 'feature reveal' },
          h('span', { class: 'feature__num', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
          f.title ? h('h3', { class: 'feature__title', dir: 'auto' }, f.title) : null,
          f.text ? h('p', { class: 'feature__text', dir: 'auto' }, f.text) : null,
        ),
      ),
    ),
  );
}

function description(p: Project): HTMLElement {
  return section('details', 'In detail', 'How it works', true,
    h('div', { class: 'prose' }, p.description.map((para) => h('p', { dir: 'auto' }, para))),
  );
}

function links(list: Link[]): HTMLElement {
  return section('links', 'Links', 'Learn more', true,
    h('ul', { class: 'link-list', role: 'list' },
      list.map((l) =>
        h('li', {},
          l.href
            ? h('a', {
                class: 'link-row',
                href: l.href,
                target: l.href.startsWith('mailto:') ? undefined : '_blank',
                rel: l.href.startsWith('mailto:') ? undefined : 'noopener noreferrer',
              },
                h('span', { class: 'link-row__kind' }, KIND_LABEL[l.kind] ?? 'Link'),
                h('span', { class: 'link-row__label', dir: 'auto' }, l.label),
                icon('arrowUpRight', 18),
              )
            : h('span', { class: 'link-row is-disabled' },
                h('span', { class: 'link-row__kind' }, KIND_LABEL[l.kind] ?? 'Link'),
                h('span', { class: 'link-row__label', dir: 'auto' }, l.label),
              ),
        ),
      ),
    ),
  );
}

const MORE_LIMIT = 6;

function more(site: Site, parent: Project | undefined, children: Project[], others: Project[]): HTMLElement {
  const rows: { p: Project; rel?: string }[] = [
    ...(parent ? [{ p: parent, rel: 'Part of' }] : []),
    ...children.map((c) => ({ p: c, rel: 'Includes' })),
    ...others.map((o) => ({ p: o })),
  ];
  const shown = rows.slice(0, MORE_LIMIT);
  const title = site.company.name ? `More from ${site.company.name}` : 'More projects';

  return h('section', { class: 'section p-more', 'aria-labelledby': 'more-title' },
    h('div', { class: 'container' },
      h('div', { class: 'p-more__head' },
        h('h2', { class: 'p-more__title', id: 'more-title', dir: 'auto' }, title),
        rows.length > shown.length
          ? h('a', { class: 'p-more__all', href: '#projects' }, `See all ${site.projects.length} projects`, icon('arrowRight', 14))
          : null,
      ),
      h('ol', { class: 'board', role: 'list' },
        shown.map(({ p, rel }, i) =>
          h('li', { 'data-tone': statusInfo(p.status).tone },
            h('a', { class: 'board__row', href: projectHref(p.id) },
              h('span', { class: 'board__num', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
              h('span', { class: 'board__text' },
                h('span', { class: 'board__name', dir: 'auto' },
                  p.name,
                  rel ? h('span', { class: 'board__rel' }, rel) : null,
                ),
                p.tagline || p.summary ? h('span', { class: 'board__tagline', dir: 'auto' }, p.tagline ?? p.summary) : null,
              ),
              statusBadge(p.status),
              icon('arrowRight', 16),
            ),
          ),
        ),
      ),
    ),
  );
}

function miniCard(p: Project, relation?: string): HTMLElement {
  return h('li', { class: 'mini-card reveal', 'data-tone': statusInfo(p.status).tone },
    h('a', { class: 'mini-card__link', href: projectHref(p.id) },
      relation ? h('span', { class: 'mini-card__rel' }, relation) : null,
      h('span', { class: 'mini-card__name', dir: 'auto' }, p.name),
      p.tagline || p.summary ? h('span', { class: 'mini-card__text', dir: 'auto' }, p.tagline ?? p.summary) : null,
      statusBadge(p.status),
    ),
  );
}

function notFound(site: Site): HTMLElement {
  return h('section', { class: 'p-intro' },
    h('div', { class: 'container' },
      h('p', { class: 'eyebrow eyebrow--mono' }, '404'),
      h('h1', { class: 'p-title' }, 'This project is not here'),
      h('p', { class: 'p-summary' }, 'The link may be old, or the project was renamed. Here is everything that exists today.'),
      h('div', { class: 'hero__actions' }, h('a', { class: 'key key--accent', href: '#projects' }, 'See all projects')),
      site.projects.length
        ? h('ul', { class: 'mini-cards mini-cards--spaced', role: 'list' }, sortProjects(site.projects).map((p) => miniCard(p)))
        : null,
    ),
  );
}

function formatDate(iso: string): HTMLElement {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const date = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
  const valid = date && !Number.isNaN(date.getTime()) && date.getUTCDate() === +m![3];
  return h('time', { datetime: valid ? iso : undefined, dir: 'auto' },
    valid ? new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(date!) : iso,
  );
}
