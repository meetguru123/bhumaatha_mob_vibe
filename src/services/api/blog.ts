import { supabase } from '../../lib/supabase';

export type BlogCategory = 'farming' | 'seeds' | 'recipes' | 'stories' | 'events' | 'guides' | 'news';
export const BLOG_CATEGORIES: BlogCategory[] = ['farming', 'guides', 'stories', 'seeds', 'recipes', 'events', 'news'];

export interface BlogCard {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  cover: string | null;
  category: BlogCategory;
  lang: string;
  featured: boolean;
  author: string;
  publishedAt: string;
  minutes: number;
}

export interface BlogPost extends BlogCard {
  body: string;
  tags: string[];
}

const COLS = 'id, slug, title, excerpt, cover_url, category, lang, translation_of, is_featured, author_name, published_at, body';
const minutes = (body: string) => Math.max(1, Math.round((body || '').split(/\s+/).filter(Boolean).length / 200));

const toCard = (r: any): BlogCard => ({
  id: r.id,
  slug: r.slug,
  title: r.title,
  excerpt: r.excerpt,
  cover: r.cover_url,
  category: r.category,
  lang: r.lang,
  featured: !!r.is_featured,
  author: r.author_name || 'BHUMAATHA team',
  publishedAt: r.published_at,
  minutes: minutes(r.body),
});

/**
 * Published posts in the reader's language: each article appears once —
 * its translation if one exists in `lang`, otherwise the original.
 */
export const fetchBlogPosts = async (lang: string, limit = 60): Promise<BlogCard[]> => {
  const { data, error } = await supabase.from('blog_posts').select(COLS).order('published_at', { ascending: false }).limit(200);
  if (error) {
    if (/does not exist|schema cache/i.test(error.message)) return [];
    throw new Error(error.message);
  }
  const rows = (data ?? []) as any[];
  const byOriginal = new Map<string, any>();
  for (const r of rows) {
    const root = r.translation_of ?? r.id;
    const current = byOriginal.get(root);
    const score = (x: any) => (x.lang === lang ? 2 : !x.translation_of ? 1 : 0);
    if (!current || score(r) > score(current)) byOriginal.set(root, r);
  }
  return [...byOriginal.values()]
    .sort((a, b) => b.published_at.localeCompare(a.published_at))
    .slice(0, limit)
    .map(toCard);
};

/** One post, switched to the reader's language when a translation exists. */
export const fetchBlogPost = async (id: string, lang: string): Promise<BlogPost | null> => {
  const { data } = await supabase.from('blog_posts').select(`${COLS}, tags`).eq('id', id).maybeSingle();
  if (!data) return null;
  let row: any = data;
  if (row.lang !== lang) {
    const root = row.translation_of ?? row.id;
    const { data: alt } = await supabase
      .from('blog_posts')
      .select(`${COLS}, tags`)
      .or(`id.eq.${root},translation_of.eq.${root}`)
      .eq('lang', lang)
      .maybeSingle();
    if (alt) row = alt;
  }
  supabase.rpc('blog_view', { p_id: row.id }).then(() => undefined, () => undefined);
  return { ...toCard(row), body: row.body ?? '', tags: row.tags ?? [] };
};
