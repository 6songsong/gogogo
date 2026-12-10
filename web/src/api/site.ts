import { request } from './client';

export type HomeSectionId = 'account' | 'stats' | 'today' | 'hero' | 'health' | 'modules';

export type HomeSection = { id: HomeSectionId; visible: boolean };

export function fetchHomeSections(): Promise<{ homeSections: HomeSection[] }> {
  return request<{ homeSections: HomeSection[] }>('/site/layout');
}
