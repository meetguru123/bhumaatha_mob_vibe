import { Seed } from '../../types';
import { mockSeeds } from '../mock/seeds';

const delay = (ms: number) => new Promise<void>(r => { setTimeout(r, ms); });

export const fetchSeeds = async (query?: string): Promise<Seed[]> => {
  await delay(500);
  if (!query) return mockSeeds;
  const q = query.toLowerCase();
  return mockSeeds.filter(
    s => s.name.toLowerCase().includes(q) || s.cropType.toLowerCase().includes(q) || s.location.toLowerCase().includes(q),
  );
};

export const fetchSeedById = async (id: string): Promise<Seed | undefined> => {
  await delay(300);
  return mockSeeds.find(s => s.id === id);
};
