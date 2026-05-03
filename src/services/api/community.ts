import { Post, CategoryKey } from '../../types';
import { mockPosts } from '../mock/community';

const delay = (ms: number) => new Promise<void>(r => { setTimeout(r, ms); });

export const fetchPosts = async (categories?: CategoryKey[]): Promise<Post[]> => {
  await delay(700);
  if (!categories || categories.length === 0) return mockPosts;
  return mockPosts.filter(p => categories.includes(p.category));
};

export const fetchPostById = async (id: string): Promise<Post | undefined> => {
  await delay(300);
  return mockPosts.find(p => p.id === id);
};
