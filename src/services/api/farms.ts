import { Farm, CategoryKey } from '../../types';
import { mockFarms } from '../mock/farms';

const delay = (ms: number) => new Promise<void>(r => { setTimeout(r, ms); });

export const fetchFarms = async (categories?: CategoryKey[]): Promise<Farm[]> => {
  await delay(700);
  if (!categories || categories.length === 0) return mockFarms;
  return mockFarms.filter(f => f.methods.some(m => categories.includes(m)));
};

export const fetchFarmById = async (id: string): Promise<Farm | undefined> => {
  await delay(300);
  return mockFarms.find(f => f.id === id);
};
