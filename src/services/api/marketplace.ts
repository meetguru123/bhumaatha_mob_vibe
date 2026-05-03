import { Product, CategoryKey } from '../../types';
import { mockProducts } from '../mock/products';

const delay = (ms: number) => new Promise<void>(r => { setTimeout(r, ms); });

export const fetchProducts = async (categories?: CategoryKey[]): Promise<Product[]> => {
  await delay(600);
  if (!categories || categories.length === 0) return mockProducts;
  return mockProducts.filter(p => categories.includes(p.category));
};

export const fetchProductById = async (id: string): Promise<Product | undefined> => {
  await delay(300);
  return mockProducts.find(p => p.id === id);
};
