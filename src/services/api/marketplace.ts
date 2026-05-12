import { Product, CategoryKey } from '../../types';
import { supabase } from '../../lib/supabase';

function mapRow(row: any): Product {
  return {
    id: row.id,
    name: row.title ?? '',
    price: 0,
    unit: 'unit',
    description: row.description ?? '',
    category: 'MARKETPLACE_BUYING' as CategoryKey,
    farmName: 'BHUMATA',
    farmId: '',
    location: '',
    images: row.thumbnail ? [row.thumbnail] : [],
    inStock: true,
  };
}

export const fetchProducts = async (categories?: CategoryKey[]): Promise<Product[]> => {
  const { data, error } = await supabase
    .from('product')
    .select('id, title, description, thumbnail, status')
    .eq('status', 'published')
    .eq('is_giftcard', false)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  const products = (data ?? []).map(mapRow);

  if (!categories || categories.length === 0) return products;
  return products.filter(p => categories.includes(p.category));
};

export const fetchProductById = async (id: string): Promise<Product | undefined> => {
  const { data, error } = await supabase
    .from('product')
    .select('id, title, description, thumbnail, status')
    .eq('id', id)
    .single();

  if (error) return undefined;
  return mapRow(data);
};
