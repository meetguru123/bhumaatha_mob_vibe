-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 012: Community feed + honest farm practices
-- Apply in the Supabase SQL editor (or `supabase db push`). Safe to re-run.
-- The mobile app detects whether these tables exist and shows a
-- "launching soon" state until they do.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Farm practices — what the farmer actually declares (no more guessing in the app)
ALTER TABLE public.farms
  ADD COLUMN IF NOT EXISTS practices text[] NOT NULL DEFAULT '{}';

-- 2. Community posts
CREATE TABLE IF NOT EXISTS public.posts (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id  uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content    text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  category   text,
  image_url  text,
  is_hidden  boolean NOT NULL DEFAULT false,   -- admin moderation
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS posts_created_idx ON public.posts(created_at DESC);

CREATE TABLE IF NOT EXISTS public.post_likes (
  post_id    uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.post_comments (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id  uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  text       text NOT NULL CHECK (char_length(text) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS post_comments_post_idx ON public.post_comments(post_id, created_at);

-- 3. Row-level security: anyone reads visible content, signed-in users write their own
ALTER TABLE public.posts         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_likes    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read visible posts"   ON public.posts;
DROP POLICY IF EXISTS "write own posts"      ON public.posts;
DROP POLICY IF EXISTS "delete own posts"     ON public.posts;
CREATE POLICY "read visible posts" ON public.posts FOR SELECT USING (NOT is_hidden);
CREATE POLICY "write own posts"    ON public.posts FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());
CREATE POLICY "delete own posts"   ON public.posts FOR DELETE TO authenticated USING (author_id = auth.uid());

DROP POLICY IF EXISTS "read likes"       ON public.post_likes;
DROP POLICY IF EXISTS "like as self"     ON public.post_likes;
DROP POLICY IF EXISTS "unlike as self"   ON public.post_likes;
CREATE POLICY "read likes"     ON public.post_likes FOR SELECT USING (true);
CREATE POLICY "like as self"   ON public.post_likes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "unlike as self" ON public.post_likes FOR DELETE TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "read comments"        ON public.post_comments;
DROP POLICY IF EXISTS "comment as self"      ON public.post_comments;
DROP POLICY IF EXISTS "delete own comments"  ON public.post_comments;
CREATE POLICY "read comments"       ON public.post_comments FOR SELECT USING (true);
CREATE POLICY "comment as self"     ON public.post_comments FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());
CREATE POLICY "delete own comments" ON public.post_comments FOR DELETE TO authenticated USING (author_id = auth.uid());

-- Admins (public.is_admin()) can moderate everything.
DROP POLICY IF EXISTS "admin posts"    ON public.posts;
DROP POLICY IF EXISTS "admin comments" ON public.post_comments;
CREATE POLICY "admin posts"    ON public.posts         FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin comments" ON public.post_comments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
