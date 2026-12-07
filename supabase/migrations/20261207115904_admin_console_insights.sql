CREATE TABLE public.admin_daily_page_views (
  day date NOT NULL,
  section text NOT NULL CHECK (section IN ('home', 'races', 'guides', 'other')),
  views bigint NOT NULL CHECK (views > 0),
  PRIMARY KEY (day, section)
);

ALTER TABLE public.admin_daily_page_views ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_daily_page_views FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.admin_daily_page_views TO service_role;

CREATE FUNCTION public.record_admin_page_view(p_section text)
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  INSERT INTO public.admin_daily_page_views AS daily (day, section, views)
  VALUES ((now() AT TIME ZONE 'UTC')::date, p_section, 1)
  ON CONFLICT (day, section) DO UPDATE SET views = daily.views + 1;
$$;

REVOKE ALL ON FUNCTION public.record_admin_page_view(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_admin_page_view(text) TO service_role;

CREATE FUNCTION public.get_admin_statistics(p_days integer DEFAULT 30, p_username text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  today date := (now() AT TIME ZONE 'UTC')::date;
  first_day date;
  previous_day date;
  first_at timestamptz;
  previous_at timestamptz;
  cutoff timestamptz := now();
  previous_cutoff timestamptz;
  result jsonb;
BEGIN
  IF p_days IS NULL OR p_days NOT IN (7, 30, 90) THEN
    RAISE EXCEPTION 'Unsupported statistics range' USING ERRCODE = '22023';
  END IF;

  IF p_username IS NOT NULL THEN
    WITH played AS (
      SELECT id, race_id, items_eaten, updated_at
      FROM public.participants
      WHERE login_code = p_username
    )
    SELECT jsonb_build_object(
      'raceCount', (SELECT count(DISTINCT race_id) FROM played),
      'activeRacesCount', (SELECT count(*) FROM public.races r WHERE r.is_active AND EXISTS (SELECT 1 FROM played p WHERE p.race_id = r.id)),
      'playersWithoutAccountCount', 0,
      'accountCount', (SELECT count(*) FROM public.logins WHERE username = p_username),
      'totalItemsCount', (SELECT coalesce(sum(greatest(items_eaten, 0)), 0) FROM played),
      'photoCount', (SELECT count(*) FROM public.race_photos f WHERE EXISTS (SELECT 1 FROM played p WHERE p.id = f.participant_id)),
      'lastActivityAt', (SELECT max(updated_at) FROM played)
    ) INTO result;

    RETURN result;
  END IF;

  first_day := today - (p_days - 1);
  previous_day := first_day - p_days;
  first_at := first_day::timestamp AT TIME ZONE 'UTC';
  previous_at := previous_day::timestamp AT TIME ZONE 'UTC';
  previous_cutoff := cutoff - (p_days * interval '24 hours');

  WITH calendar AS (
    SELECT first_day + offset_days AS day
    FROM generate_series(0, p_days - 1) AS series(offset_days)
  ), accounts_by_day AS (
    SELECT (created_at AT TIME ZONE 'UTC')::date AS day, count(*) AS total
    FROM public.logins
    WHERE created_at >= previous_at AND created_at < cutoff
    GROUP BY 1
  ), races_by_day AS (
    SELECT (created_at AT TIME ZONE 'UTC')::date AS day, count(*) AS total
    FROM public.races
    WHERE created_at >= previous_at AND created_at < cutoff
    GROUP BY 1
  ), recorded AS (
    SELECT min(day) AS traffic_first_day FROM public.admin_daily_page_views
  ), page_views_by_day AS (
    SELECT day, sum(views) AS total
    FROM public.admin_daily_page_views
    WHERE day BETWEEN first_day AND today
    GROUP BY day
  ), daily AS (
    SELECT calendar.day, coalesce(accounts.total, 0) AS accounts,
      coalesce(races.total, 0) AS races,
      CASE WHEN calendar.day >= recorded.traffic_first_day THEN coalesce(views.total, 0) END AS "pageViews"
    FROM calendar
    CROSS JOIN recorded
    LEFT JOIN accounts_by_day accounts USING (day)
    LEFT JOIN races_by_day races USING (day)
    LEFT JOIN page_views_by_day views USING (day)
  ), foods AS (
    SELECT coalesce(food_type, 'unknown') AS type, count(*) AS count
    FROM public.races
    WHERE created_at >= first_at AND created_at < cutoff
    GROUP BY 1
  ), sections AS (
    SELECT section, sum(views) AS views
    FROM public.admin_daily_page_views
    WHERE day BETWEEN first_day AND today
    GROUP BY section
  ), participation AS (
    SELECT
      count(*) FILTER (WHERE nullif(btrim(login_code), '') IS NULL) AS guest_entries,
      coalesce(sum(greatest(items_eaten, 0)), 0) AS items,
      max(greatest(created_at, updated_at)) AS last_activity,
      count(*) FILTER (WHERE created_at >= first_at AND created_at < cutoff) AS entries,
      count(DISTINCT nullif(upper(btrim(login_code)), '')) FILTER (
        WHERE greatest(created_at, updated_at) >= first_at AND greatest(created_at, updated_at) < cutoff
      ) AS accounts_with_activity
    FROM public.participants
  ), race_totals AS (
    SELECT count(*) AS total, count(*) FILTER (WHERE is_active) AS open,
      count(*) FILTER (WHERE NOT is_active AND ended_at >= first_at AND ended_at < cutoff) AS finished,
      max(greatest(created_at, ended_at)) AS last_activity
    FROM public.races
  )
  SELECT jsonb_build_object(
    'raceCount', race_totals.total,
    'activeRacesCount', race_totals.open,
    'playersWithoutAccountCount', participation.guest_entries,
    'accountCount', (SELECT count(*) FROM public.logins),
    'totalItemsCount', participation.items,
    'photoCount', (SELECT count(*) FROM public.race_photos),
    'lastActivityAt', greatest(participation.last_activity, race_totals.last_activity, (SELECT max(created_at) FROM public.logins)),
    'period', jsonb_build_object(
      'days', p_days,
      'from', first_day,
      'to', today,
      'accounts', (SELECT coalesce(sum(accounts), 0) FROM daily),
      'previousAccounts', (SELECT count(*) FROM public.logins WHERE created_at >= previous_at AND created_at < previous_cutoff),
      'races', (SELECT coalesce(sum(races), 0) FROM daily),
      'previousRaces', (SELECT count(*) FROM public.races WHERE created_at >= previous_at AND created_at < previous_cutoff),
      'finishedRaces', race_totals.finished,
      'participantEntries', participation.entries,
      'accountsWithActivity', participation.accounts_with_activity,
      'trafficSince', (SELECT traffic_first_day FROM recorded),
      'pageViews', CASE WHEN (SELECT traffic_first_day FROM recorded) <= today
        THEN (SELECT coalesce(sum(total), 0) FROM page_views_by_day) END,
      'daily', (SELECT jsonb_agg(to_jsonb(daily) ORDER BY day) FROM daily),
      'foods', (SELECT coalesce(jsonb_agg(to_jsonb(foods) ORDER BY count DESC, type), '[]'::jsonb) FROM foods),
      'sections', (SELECT coalesce(jsonb_agg(to_jsonb(sections) ORDER BY views DESC, section), '[]'::jsonb) FROM sections)
    )
  ) INTO result
  FROM participation CROSS JOIN race_totals;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_statistics(integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_statistics(integer, text) TO service_role;

NOTIFY pgrst, 'reload schema';
