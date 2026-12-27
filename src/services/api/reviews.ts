import { supabase } from '../../lib/supabase';

/** Things members can review. Store products have their own reviews in the shop. */
export type ReviewTarget = 'farm' | 'event' | 'stay' | 'seed' | 'forest_space';

export interface Review {
  id: string;
  userId: string;
  author: string;
  avatar?: string;
  rating: number;
  body: string;
  photos: string[];
  hidden: boolean;
  hiddenReason: string | null;
  reply: string | null;
  replyByOwner: boolean;
  repliedAt: string | null;
  createdAt: string;
}

export interface ReviewBundle {
  reviews: Review[];
  average: number;
  count: number;
  mine?: Review;
  /** may this member write (or edit) a review */
  canReview: boolean;
  /** this member owns the place (can reply, can't review) */
  isOwner: boolean;
}

const nameOf = (u: any) => (u ? [u.first_name, u.last_name].filter(Boolean).join(' ') : '') || 'Member';

export const fetchReviews = async (type: ReviewTarget, id: string, userId?: string): Promise<ReviewBundle> => {
  const [list, stats, can, owner] = await Promise.all([
    supabase
      .from('reviews')
      .select('id, user_id, rating, body, photos, status, hidden_reason, reply, replied_by, replied_at, created_at, author:public_profiles!user_id(first_name, last_name, avatar_url)')
      .eq('target_type', type)
      .eq('target_id', id)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase.from('review_stats').select('average, count').eq('target_type', type).eq('target_id', id).maybeSingle(),
    userId ? supabase.rpc('can_review', { p_type: type, p_id: id }) : Promise.resolve({ data: false }),
    supabase.rpc('review_target_owner', { p_type: type, p_id: id }),
  ]);
  if (list.error) throw new Error(list.error.message);
  const ownerId = (owner.data as string | null) ?? null;
  const reviews: Review[] = (list.data ?? [])
    // Admin accounts can read hidden reviews; only the author should see theirs.
    .filter((r: any) => r.status === 'published' || r.user_id === userId)
    .map((r: any) => ({
      id: r.id,
      userId: r.user_id,
      author: nameOf(r.author),
      avatar: r.author?.avatar_url ?? undefined,
      rating: r.rating,
      body: r.body ?? '',
      photos: r.photos ?? [],
      hidden: r.status === 'hidden',
      hiddenReason: r.hidden_reason,
      reply: r.reply,
      replyByOwner: !!ownerId && r.replied_by === ownerId,
      repliedAt: r.replied_at,
      createdAt: r.created_at,
    }));
  const mine = userId ? reviews.find(r => r.userId === userId) : undefined;
  return {
    reviews: mine ? [mine, ...reviews.filter(r => r !== mine)] : reviews,
    average: Number((stats.data as any)?.average ?? 0),
    count: Number((stats.data as any)?.count ?? 0),
    mine,
    canReview: !!can.data,
    isOwner: !!userId && ownerId === userId,
  };
};

export const saveReview = async (userId: string, type: ReviewTarget, id: string, rating: number, body: string, photos: string[]) => {
  const { error } = await supabase
    .from('reviews')
    .upsert({ user_id: userId, target_type: type, target_id: id, rating, body: body.trim() || null, photos }, { onConflict: 'target_type,target_id,user_id' });
  if (error) throw new Error(error.message);
};

export const deleteReview = async (reviewId: string) => {
  const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
  if (error) throw new Error(error.message);
};

export const replyToReview = async (reviewId: string, reply: string) => {
  const { error } = await supabase.rpc('reply_to_review', { p_review: reviewId, p_reply: reply.trim() });
  if (error) throw new Error(error.message);
};
