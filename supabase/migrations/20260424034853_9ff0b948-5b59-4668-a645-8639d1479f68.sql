-- Search history table (server-side, per authenticated user)
CREATE TABLE public.search_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  term TEXT NOT NULL,
  term_lower TEXT GENERATED ALWAYS AS (lower(term)) STORED,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Prevent duplicates per user (case-insensitive)
CREATE UNIQUE INDEX search_history_user_term_unique
  ON public.search_history(user_id, term_lower);

-- Fast lookup of recent terms per user
CREATE INDEX search_history_user_recent_idx
  ON public.search_history(user_id, updated_at DESC);

-- Enable RLS
ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;

-- Users can view their own history
CREATE POLICY "Users view own search history"
ON public.search_history
FOR SELECT
USING (auth.uid() = user_id);

-- Users can insert their own history
CREATE POLICY "Users insert own search history"
ON public.search_history
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own history (to bump updated_at on duplicates)
CREATE POLICY "Users update own search history"
ON public.search_history
FOR UPDATE
USING (auth.uid() = user_id);

-- Users can delete their own history
CREATE POLICY "Users delete own search history"
ON public.search_history
FOR DELETE
USING (auth.uid() = user_id);

-- Reuse existing public.update_updated_at_column() trigger
CREATE TRIGGER update_search_history_updated_at
BEFORE UPDATE ON public.search_history
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();