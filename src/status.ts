import type { Project } from './data';

export interface StatusInfo {
  key: string;
  label: string;
  hint: string;
  tone: 'ok' | 'beta' | 'dev' | 'archived' | 'unknown';
  rank: number;
}

const KNOWN: Record<string, Omit<StatusInfo, 'key'>> = {
  released: { label: 'Available now', hint: 'Ready to use today', tone: 'ok', rank: 0 },
  beta: { label: 'Beta', hint: 'Usable today, still changing', tone: 'beta', rank: 1 },
  in_development: { label: 'In development', hint: 'Being built, not available yet', tone: 'dev', rank: 2 },
  archived: { label: 'Archived', hint: 'No longer maintained', tone: 'archived', rank: 4 },
};

export const STATUS_ORDER = Object.keys(KNOWN);

export function statusInfo(status: string): StatusInfo {
  const known = KNOWN[status];
  if (known) return { key: status, ...known };
  return { key: status, label: status || 'Status unknown', hint: '', tone: 'unknown', rank: 3 };
}

export function sortProjects(projects: Project[]): Project[] {
  return [...projects].sort(
    (a, b) =>
      Number(b.featured) - Number(a.featured) ||
      statusInfo(a.status).rank - statusInfo(b.status).rank ||
      a.name.localeCompare(b.name),
  );
}

export function statusCounts(projects: Project[]): { info: StatusInfo; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of projects) counts.set(p.status, (counts.get(p.status) ?? 0) + 1);
  return [...counts.entries()]
    .map(([key, count]) => ({ info: statusInfo(key), count }))
    .sort((a, b) => a.info.rank - b.info.rank || a.info.label.localeCompare(b.info.label));
}
