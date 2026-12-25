import { Product, CategoryKey } from '../../types';
import { supabase } from '../../lib/supabase';

// Medusa ships starter products (t-shirts, sweatshirts…) that have nothing to do with natural farming.
// Hide them until they are deleted in the Medusa admin.
const MEDUSA_DEMO_HANDLES = new Set(['t-shirt', 'sweatshirt', 'sweatpants', 'shorts']);

function mapRow(row: any): Product {
  return {
    id: row.id,
    name: row.title ?? '',
    // Prices live in Medusa's pricing module; until the Store API is wired, show "price on request" — never ₹0.
    price: null,
    unit: '',
    description: row.description ?? '',
    category: 'MARKETPLACE_BUYING' as CategoryKey,
    farmName: 'BHUMATA store',
    farmId: '',
    location: '',
    images: row.thumbnail ? [row.thumbnail] : [],
    inStock: true,
  };
}

export const fetchProducts = async (categories?: CategoryKey[]): Promise<Product[]> => {
  const { data, error } = await supabase
    .from('product')
    .select('id, title, handle, description, thumbnail, status')
    .eq('status', 'published')
    .eq('is_giftcard', false)
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  const products = (data ?? []).filter(r => !MEDUSA_DEMO_HANDLES.has(r.handle)).map(mapRow);
  if (!categories || categories.length === 0) return products;
  return products.filter(p => categories.includes(p.category));
};

export const fetchProductById = async (id: string): Promise<Product | undefined> => {
  const { data, error } = await supabase
    .from('product')
    .select('id, title, handle, description, thumbnail, status')
    .eq('id', id)
    .single();
  if (error) return undefined;
  return mapRow(data);
};
