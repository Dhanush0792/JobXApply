-- ==============================================================================
-- Migration 06: Admin Analytics v2 (Additive, Backward-Compatible, RLS Locked)
-- Target: Supabase / PostgreSQL 16
-- ==============================================================================

-- 1. Daily pre-aggregated page engagement rollups (fast Overview even at scale)
CREATE TABLE IF NOT EXISTS public.page_engagement_daily (
  day_key VARCHAR(10) NOT NULL,
  path VARCHAR(160) NOT NULL,
  views BIGINT NOT NULL DEFAULT 0,
  total_active_ms BIGINT NOT NULL DEFAULT 0,
  unique_sessions BIGINT NOT NULL DEFAULT 0,
  updated_at BIGINT NOT NULL,
  PRIMARY KEY (day_key, path)
);

-- 2. Lightweight per-user activity rollup (no resume text, no gov IDs)
CREATE TABLE IF NOT EXISTS public.user_activity_summary (
  user_id VARCHAR(255) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  distinct_days_active INT NOT NULL DEFAULT 0,
  total_active_ms BIGINT NOT NULL DEFAULT 0,
  last_page VARCHAR(160),
  last_active_at BIGINT,
  autofill_success_count INT NOT NULL DEFAULT 0,
  updated_at BIGINT NOT NULL
);

-- 3. Composite index for fast date-range aggregations on analytics_events
CREATE INDEX IF NOT EXISTS idx_analytics_created_event
  ON public.analytics_events (created_at DESC, event_name);

CREATE INDEX IF NOT EXISTS idx_page_engagement_day
  ON public.page_engagement_daily (day_key DESC, total_active_ms DESC);

-- 4. Lock down privileges with RLS (backend owns all access)
ALTER TABLE public.page_engagement_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity_summary ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.page_engagement_daily FROM PUBLIC;
REVOKE ALL ON public.user_activity_summary FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON public.page_engagement_daily FROM anon;
    REVOKE ALL ON public.user_activity_summary FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON public.page_engagement_daily FROM authenticated;
    REVOKE ALL ON public.user_activity_summary FROM authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT ALL ON public.page_engagement_daily TO service_role;
    GRANT ALL ON public.user_activity_summary TO service_role;
  END IF;
END $$;
