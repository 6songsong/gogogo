import { db } from '../db/index.js';

export const homeSectionIds = ['account', 'stats', 'today', 'hero', 'health', 'modules'] as const;

export type HomeSectionId = (typeof homeSectionIds)[number];
export type HomeSection = { id: HomeSectionId; visible: boolean };

export const defaultHomeSections: HomeSection[] = homeSectionIds.map((id) => ({
  id,
  visible: true,
}));

const SETTINGS_KEY = 'home_sections';

export function getHomeSections(): HomeSection[] {
  const row = db.prepare('SELECT value_json FROM site_settings WHERE key = ?').get(SETTINGS_KEY) as
    | { value_json: string }
    | undefined;

  if (!row) {
    return defaultHomeSections;
  }

  try {
    const parsed = JSON.parse(row.value_json) as Array<{ id?: string; visible?: boolean }>;
    const known = new Set<string>(homeSectionIds);
    const merged: HomeSection[] = [];

    for (const item of parsed) {
      if (item.id && known.has(item.id) && !merged.some((entry) => entry.id === item.id)) {
        merged.push({ id: item.id as HomeSectionId, visible: item.visible !== false });
      }
    }

    for (const section of defaultHomeSections) {
      if (!merged.some((entry) => entry.id === section.id)) {
        merged.push(section);
      }
    }

    return merged;
  } catch {
    return defaultHomeSections;
  }
}

export function saveHomeSections(sections: HomeSection[]): HomeSection[] {
  const next = sections.map((section) => ({
    id: section.id,
    visible: Boolean(section.visible),
  }));

  db.prepare(
    `INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
  ).run(SETTINGS_KEY, JSON.stringify(next), new Date().toISOString());

  return getHomeSections();
}
