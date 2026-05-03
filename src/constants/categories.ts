import { CategoryKey } from '../types';

export interface Category {
  key: CategoryKey;
  labelKey: string;
  icon: string;
  color: string;
}

export const CATEGORIES: Category[] = [
  { key: 'PERMACULTURE', labelKey: 'categories.permaculture', icon: 'leaf', color: '#5A7A2B' },
  { key: 'FOREST_FARMING', labelKey: 'categories.forestFarming', icon: 'tree', color: '#2E7D32' },
  { key: 'DESI_COW_REARING', labelKey: 'categories.desiCow', icon: 'cow', color: '#8B6914' },
  { key: 'SEED_SAVING', labelKey: 'categories.seedSaving', icon: 'seed', color: '#795548' },
  { key: 'PALEKAR_NF', labelKey: 'categories.palekarNF', icon: 'sprout', color: '#558B2F' },
  { key: 'REGENERATIVE', labelKey: 'categories.regenerative', icon: 'recycle', color: '#00796B' },
  { key: 'NATURE_EXPLORATION', labelKey: 'categories.natureExploration', icon: 'camera', color: '#0277BD' },
  { key: 'WORKSHOPS_EVENTS', labelKey: 'categories.workshops', icon: 'calendar', color: '#AD1457' },
  { key: 'MARKETPLACE_BUYING', labelKey: 'categories.buying', icon: 'cart', color: '#E65100' },
  { key: 'MARKETPLACE_SELLING', labelKey: 'categories.selling', icon: 'storefront', color: '#6A1B9A' },
  { key: 'VOLUNTEERING', labelKey: 'categories.volunteering', icon: 'hand-heart', color: '#C62828' },
];

export const getCategoryByKey = (key: CategoryKey): Category | undefined =>
  CATEGORIES.find(c => c.key === key);

export const FARMING_CATEGORIES: CategoryKey[] = [
  'PERMACULTURE',
  'FOREST_FARMING',
  'DESI_COW_REARING',
  'SEED_SAVING',
  'PALEKAR_NF',
  'REGENERATIVE',
];
