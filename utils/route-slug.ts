export const slugify = (value: string): string => {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
};

export const buildIdSlug = (id: number | string, label?: string): string => {
  const safeId = String(id);
  const slug = label ? slugify(label) : '';
  return slug ? `${safeId}-${slug}` : safeId;
};

export const parseIdFromSlug = (value: string | null | undefined): number | null => {
  if (!value) return null;
  const match = String(value).match(/^\d+/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
};
