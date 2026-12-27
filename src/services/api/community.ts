import { Post, CategoryKey, Comment } from '../../types';
import { supabase } from '../../lib/supabase';

/**
 * Community needs migration 012 (posts, post_likes, post_comments).
 * Until it is applied, `fetchPosts` reports `available: false` and the app
 * shows an honest "launching soon" screen instead of a fake feed.
 */
export interface Feed { available: boolean; posts: Post[] }

const isMissingTable = (msg?: string) => !!msg && /(does not exist|could not find the table|schema cache)/i.test(msg);
const authorName = (u: any) => (u ? [u.first_name, u.last_name].filter(Boolean).join(' ') : '') || 'Member';

function mapPost(row: any, userId?: string): Post {
  const likes: { user_id: string }[] = row.post_likes ?? [];
  return {
    id: row.id,
    author: { id: row.author_id, name: authorName(row.public_profiles), phone: '', role: 'consumer' },
    content: row.content,
    image: row.image_url ?? undefined,
    category: (row.category ?? 'PERMACULTURE') as CategoryKey,
    likes: likes.length,
    liked: !!userId && likes.some(l => l.user_id === userId),
    comments: (row.post_comments ?? []).map((c: any): Comment => ({
      id: c.id,
      author: { id: c.author_id, name: authorName(c.public_profiles), phone: '', role: 'consumer' },
      text: c.text,
      createdAt: c.created_at,
    })),
    createdAt: row.created_at,
  };
}

const SELECT = 'id, author_id, content, category, image_url, created_at, public_profiles!author_id(first_name, last_name), post_likes(user_id), post_comments(id, author_id, text, created_at, public_profiles!author_id(first_name, last_name))';

export const fetchPosts = async (categories?: CategoryKey[], userId?: string): Promise<Feed> => {
  const { data, error } = await supabase.from('posts').select(SELECT).order('created_at', { ascending: false }).limit(50);
  if (error) {
    if (isMissingTable(error.message)) return { available: false, posts: [] };
    throw new Error(error.message);
  }
  const posts = (data ?? []).map(r => mapPost(r, userId));
  if (!categories?.length) return { available: true, posts };
  const preferred = posts.filter(p => categories.includes(p.category));
  return { available: true, posts: preferred.length ? preferred : posts };
};

export const fetchPostById = async (id: string, userId?: string): Promise<Post | undefined> => {
  const { data, error } = await supabase.from('posts').select(SELECT).eq('id', id).single();
  if (error || !data) return undefined;
  const post = mapPost(data, userId);
  post.comments.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return post;
};

export const createPost = async (userId: string, content: string, category: CategoryKey | '') => {
  const { error } = await supabase.from('posts').insert({ author_id: userId, content: content.trim(), category: category || null });
  if (error) throw new Error(error.message);
};

export const setLike = async (postId: string, userId: string, like: boolean) => {
  const { error } = like
    ? await supabase.from('post_likes').insert({ post_id: postId, user_id: userId })
    : await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId);
  if (error && !/duplicate/i.test(error.message)) throw new Error(error.message);
};

export const addComment = async (postId: string, userId: string, text: string) => {
  const { error } = await supabase.from('post_comments').insert({ post_id: postId, author_id: userId, text: text.trim() });
  if (error) throw new Error(error.message);
};
