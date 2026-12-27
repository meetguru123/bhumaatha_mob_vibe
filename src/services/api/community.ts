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
    author: { id: row.author_id, name: authorName(row.public_profiles), phone: '', role: 'consumer', avatar: row.public_profiles?.avatar_url ?? undefined },
    content: row.content,
    image: row.image_url ?? undefined,
    photos: [...(row.image_url ? [row.image_url] : []), ...((row.photos ?? []) as string[])].filter((u, i, a) => a.indexOf(u) === i),
    category: (row.category ?? 'PERMACULTURE') as CategoryKey,
    likes: likes.length,
    liked: !!userId && likes.some(l => l.user_id === userId),
    // Admins can read hidden comments through RLS; the app never shows them.
    comments: (row.post_comments ?? [])
      .filter((c: any) => !c.is_hidden)
      .map((c: any): Comment => ({
        id: c.id,
        author: { id: c.author_id, name: authorName(c.public_profiles), phone: '', role: 'consumer', avatar: c.public_profiles?.avatar_url ?? undefined },
        text: c.text,
        createdAt: c.created_at,
      })),
    createdAt: row.created_at,
    pinned: !!row.is_pinned,
    announcement: !!row.is_announcement,
    hidden: !!row.is_hidden,
    hiddenReason: row.hidden_reason ?? null,
  };
}

const PROFILE = 'public_profiles!author_id(first_name, last_name, avatar_url)';
const SELECT = `id, author_id, content, category, image_url, photos, is_pinned, is_announcement, is_hidden, hidden_reason, created_at, ${PROFILE}, post_likes(user_id), post_comments(id, author_id, text, is_hidden, created_at, ${PROFILE})`;

/** Pinned first, then newest. Hidden posts only for their author (admins can read them too, but the app skips them). */
const tidy = (posts: Post[], userId?: string) =>
  posts
    .filter(p => !p.hidden || p.author.id === userId)
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.createdAt.localeCompare(a.createdAt));

export const fetchPosts = async (categories?: CategoryKey[], userId?: string): Promise<Feed> => {
  const { data, error } = await supabase.from('posts').select(SELECT).order('created_at', { ascending: false }).limit(60);
  if (error) {
    if (isMissingTable(error.message)) return { available: false, posts: [] };
    throw new Error(error.message);
  }
  const posts = tidy((data ?? []).map(r => mapPost(r, userId)), userId);
  if (!categories?.length) return { available: true, posts };
  // Team posts always show; otherwise prefer the member's chosen topics.
  const preferred = posts.filter(p => p.announcement || categories.includes(p.category));
  return { available: true, posts: preferred.some(p => !p.announcement) ? preferred : posts };
};

export const fetchPostById = async (id: string, userId?: string): Promise<Post | undefined> => {
  const { data, error } = await supabase.from('posts').select(SELECT).eq('id', id).single();
  if (error || !data) return undefined;
  const post = mapPost(data, userId);
  if (post.hidden && post.author.id !== userId) return undefined;
  post.comments.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return post;
};

/** Friendlier wording for the database's posting rule (muted members). */
const postError = (msg: string) => (/row-level security|can_post/i.test(msg) ? 'MUTED' : msg);

export const createPost = async (userId: string, content: string, category: CategoryKey | '', photos: string[] = []) => {
  const { error } = await supabase.from('posts').insert({ author_id: userId, content: content.trim(), category: category || null, photos });
  if (error) throw new Error(postError(error.message));
};

export const setLike = async (postId: string, userId: string, like: boolean) => {
  const { error } = like
    ? await supabase.from('post_likes').insert({ post_id: postId, user_id: userId })
    : await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId);
  if (error && !/duplicate/i.test(error.message)) throw new Error(error.message);
};

export const addComment = async (postId: string, userId: string, text: string) => {
  const { error } = await supabase.from('post_comments').insert({ post_id: postId, author_id: userId, text: text.trim() });
  if (error) throw new Error(postError(error.message));
};

export const deletePost = async (postId: string) => {
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) throw new Error(error.message);
};

export const deleteComment = async (commentId: string) => {
  const { error } = await supabase.from('post_comments').delete().eq('id', commentId);
  if (error) throw new Error(error.message);
};

export type ReportReason = 'spam' | 'abuse' | 'misleading' | 'off_topic' | 'other';
export const REPORT_REASONS: ReportReason[] = ['spam', 'abuse', 'misleading', 'off_topic', 'other'];

/** Report a post or a comment to the team. Reporting the same thing twice is quietly accepted. */
export const reportContent = async (userId: string, target: { postId?: string; commentId?: string }, reason: ReportReason, note?: string) => {
  const { error } = await supabase.from('community_reports').insert({
    reporter_id: userId,
    post_id: target.postId ?? null,
    comment_id: target.commentId ?? null,
    reason,
    note: note?.trim() || null,
  });
  if (error && !/duplicate|unique/i.test(error.message)) throw new Error(error.message);
};

/** Muted members can read but not post or comment. Returns when the mute ends, or null. */
export const fetchMuteUntil = async (userId: string): Promise<string | null> => {
  const { data } = await supabase.from('users').select('community_muted_until').eq('id', userId).maybeSingle();
  const until = (data as { community_muted_until?: string | null } | null)?.community_muted_until ?? null;
  return until && new Date(until).getTime() > Date.now() ? until : null;
};
