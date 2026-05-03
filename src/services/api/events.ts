import { Event, CategoryKey } from '../../types';
import { mockEvents } from '../mock/events';

const delay = (ms: number) => new Promise<void>(r => { setTimeout(r, ms); });

export const fetchEvents = async (categories?: CategoryKey[]): Promise<Event[]> => {
  await delay(600);
  if (!categories || categories.length === 0) return mockEvents;
  return mockEvents.filter(e => categories.includes(e.category));
};

export const fetchEventById = async (id: string): Promise<Event | undefined> => {
  await delay(300);
  return mockEvents.find(e => e.id === id);
};
