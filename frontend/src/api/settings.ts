import { api } from './client';
import type { SiteSettings } from '../types';

export function fetchPublicSettings() {
  return api.get<{ settings: SiteSettings }>('/settings');
}
