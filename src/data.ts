export interface Link {
  kind: string;
  label: string;

  href?: string;
}

export interface Highlight {
  value?: string;
  label?: string;
}

export interface Feature {
  title?: string;
  text?: string;
}

export interface Project {
  id: string;
  name: string;
  status: string;
  tagline?: string;
  summary?: string;
  description: string[];
  audience?: string;
  statusNote?: string;
  category?: string;
  tags: string[];
  license?: string;
  install?: string;
  links: Link[];
  highlights: Highlight[];
  features: Feature[];
  image?: string;
  parent?: string;
  featured: boolean;
  updated?: string;
}

export interface Company {
  name: string;
  tagline?: string;
  about: string[];
  email?: string;
  links: Link[];
}

export interface Site {
  company: Company;
  projects: Project[];
}

type Raw = Record<string, unknown>;

const DATA_URL = './site.json';

export async function loadSite(): Promise<Site> {
  const dataUrl = new URL(DATA_URL, document.baseURI);
  const res = await fetch(dataUrl, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`site.json: HTTP ${res.status}`);
  const raw: unknown = await res.json();
  return normaliseSite(isObject(raw) ? raw : {}, dataUrl);
}

export function normaliseSite(raw: Raw, dataUrl: URL): Site {
  const c = isObject(raw.company) ? raw.company : {};
  const contact = isObject(c.contact) ? c.contact : {};
  const email = text(contact.email);

  const company: Company = {
    name: text(c.name) ?? '',
    tagline: text(c.tagline),
    about: paragraphs(c.about),
    email: email && safeHref(`mailto:${email}`, dataUrl) ? email : undefined,
    links: links(c.links, dataUrl),
  };

  const seen = new Set<string>();
  const projects: Project[] = [];
  for (const item of list(raw.projects)) {
    if (!isObject(item)) continue;
    const p = normaliseProject(item, dataUrl);
    if (!p || seen.has(p.id)) continue;
    seen.add(p.id);
    projects.push(p);
  }

  return { company, projects };
}

function normaliseProject(r: Raw, dataUrl: URL): Project | undefined {
  const id = text(r.id);
  if (!id) return undefined;
  const image = text(r.image);
  return {
    id,
    name: text(r.name) ?? id,
    status: text(r.status) ?? '',
    tagline: text(r.tagline),
    summary: text(r.summary),
    description: paragraphs(r.description),
    audience: text(r.audience),
    statusNote: text(r.status_note),
    category: text(r.category),
    tags: unique(list(r.tags).map(text).filter(isString)),
    license: text(r.license),
    install: text(r.install),
    links: links(r.links, dataUrl),
    highlights: list(r.highlights)
      .filter(isObject)
      .map((h) => ({ value: text(h.value), label: text(h.label) }))
      .filter((h) => h.value || h.label),
    features: list(r.features)
      .filter(isObject)
      .map((f) => ({ title: text(f.title), text: text(f.text) }))
      .filter((f) => f.title || f.text),
    image: image ? safeHref(image, dataUrl, ['http:', 'https:']) : undefined,
    parent: text(r.parent),
    featured: r.featured === true,
    updated: text(r.updated),
  };
}

function isObject(v: unknown): v is Raw {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isString(v: unknown): v is string {
  return typeof v === 'string';
}

function text(v: unknown): string | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  return t ? t : undefined;
}

function list(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function unique(items: string[]): string[] {
  return [...new Set(items)];
}

function paragraphs(v: unknown): string[] {
  const t = text(v);
  if (!t) return [];
  return t
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function links(v: unknown, dataUrl: URL): Link[] {
  return list(v)
    .filter(isObject)
    .map((l) => {
      const url = text(l.url);
      const href = url ? safeHref(url, dataUrl) : undefined;
      const label = text(l.label) ?? (href ? displayUrl(href) : url);
      return { kind: (text(l.kind) ?? 'link').toLowerCase(), label: label ?? '', href };
    })
    .filter((l) => l.label);
}

export function safeHref(
  url: string,
  base: URL,
  allowed: string[] = ['http:', 'https:', 'mailto:'],
): string | undefined {
  try {
    const u = new URL(url, base);
    return allowed.includes(u.protocol) ? u.href : undefined;
  } catch {
    return undefined;
  }
}

export function displayUrl(href: string): string {
  try {
    const u = new URL(href);
    if (u.protocol === 'mailto:') return u.pathname;
    return u.host + (u.pathname === '/' ? '' : u.pathname);
  } catch {
    return href;
  }
}
