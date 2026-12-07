CREATE OR REPLACE FUNCTION public.get_admin_statistics(p_days integer DEFAULT 30, p_username text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  bucket_unit text := CASE WHEN p_days IS NULL THEN 'month' ELSE 'day' END;
  bucket_step interval := CASE WHEN p_days IS NULL THEN interval '1 month' ELSE interval '1 day' END;
  today date := (now() AT TIME ZONE 'UTC')::date;
  first_day date;
  previous_day date;
  first_at timestamptz;
  previous_at timestamptz;
  cutoff timestamptz := now();
  previous_cutoff timestamptz;
  result jsonb;
BEGIN
  IF p_days NOT IN (7, 30, 90) THEN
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

  first_day := CASE WHEN p_days IS NULL THEN least(
    today,
    (SELECT (min(created_at) AT TIME ZONE 'UTC')::date FROM public.logins),
    (SELECT (min(created_at) AT TIME ZONE 'UTC')::date FROM public.races),
    (SELECT (min(created_at) AT TIME ZONE 'UTC')::date FROM public.participants),
    (SELECT min(day) FROM public.admin_daily_page_views)
  ) ELSE today - (p_days - 1) END;
  previous_day := first_day - p_days;
  first_at := first_day::timestamp AT TIME ZONE 'UTC';
  previous_at := previous_day::timestamp AT TIME ZONE 'UTC';
  previous_cutoff := cutoff - (p_days * interval '24 hours');

  WITH calendar AS (
    SELECT bucket::date AS day
    FROM generate_series(
      date_trunc(bucket_unit, first_day::timestamp),
      date_trunc(bucket_unit, today::timestamp),
      bucket_step
    ) AS series(bucket)
  ), accounts_by_day AS (
    SELECT date_trunc(bucket_unit, created_at AT TIME ZONE 'UTC')::date AS day, count(*) AS total
    FROM public.logins
    WHERE created_at >= first_at AND created_at < cutoff
    GROUP BY 1
  ), races_by_day AS (
    SELECT date_trunc(bucket_unit, created_at AT TIME ZONE 'UTC')::date AS day, count(*) AS total
    FROM public.races
    WHERE created_at >= first_at AND created_at < cutoff
    GROUP BY 1
  ), recorded AS (
    SELECT min(day) AS traffic_first_day FROM public.admin_daily_page_views
  ), page_views_by_day AS (
    SELECT date_trunc(bucket_unit, day::timestamp)::date AS day, sum(views) AS total
    FROM public.admin_daily_page_views
    WHERE day BETWEEN first_day AND today
    GROUP BY 1
  ), daily AS (
    SELECT calendar.day, coalesce(accounts.total, 0) AS accounts,
      coalesce(races.total, 0) AS races,
      CASE WHEN calendar.day >= date_trunc(bucket_unit, recorded.traffic_first_day::timestamp)::date THEN coalesce(views.total, 0) END AS "pageViews"
    FROM calendar
    CROSS JOIN recorded
    LEFT JOIN accounts_by_day accounts USING (day)
    LEFT JOIN races_by_day races USING (day)
    LEFT JOIN page_views_by_day views USING (day)
  ), race_sizes AS (
    SELECT r.food_type AS type,
      (SELECT count(*) FROM public.participants p WHERE p.race_id = r.id) AS players
    FROM public.races r
    WHERE p_days IS NULL OR (r.created_at >= first_at AND r.created_at < cutoff)
  ), foods AS (
    SELECT type, count(*) AS count FROM race_sizes GROUP BY type
  ), distribution AS (
    SELECT players, count(*) AS races FROM race_sizes GROUP BY players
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
      count(*) FILTER (WHERE p_days IS NULL OR (created_at >= first_at AND created_at < cutoff)) AS entries,
      count(DISTINCT nullif(upper(btrim(login_code)), '')) FILTER (
        WHERE p_days IS NULL OR (greatest(created_at, updated_at) >= first_at AND greatest(created_at, updated_at) < cutoff)
      ) AS accounts_with_activity
    FROM public.participants
  ), race_totals AS (
    SELECT count(*) AS total, count(*) FILTER (WHERE is_active) AS open,
      count(*) FILTER (WHERE NOT is_active AND (p_days IS NULL OR (ended_at >= first_at AND ended_at < cutoff))) AS finished,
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
      'granularity', bucket_unit,
      'from', first_day,
      'to', today,
      'accounts', CASE WHEN p_days IS NULL THEN (SELECT count(*) FROM public.logins) ELSE (SELECT coalesce(sum(accounts), 0) FROM daily) END,
      'previousAccounts', CASE WHEN p_days IS NOT NULL THEN (SELECT count(*) FROM public.logins WHERE created_at >= previous_at AND created_at < previous_cutoff) END,
      'races', CASE WHEN p_days IS NULL THEN race_totals.total ELSE (SELECT coalesce(sum(races), 0) FROM daily) END,
      'previousRaces', CASE WHEN p_days IS NOT NULL THEN (SELECT count(*) FROM public.races WHERE created_at >= previous_at AND created_at < previous_cutoff) END,
      'finishedRaces', race_totals.finished,
      'participantEntries', participation.entries,
      'accountsWithActivity', participation.accounts_with_activity,
      'trafficSince', (SELECT traffic_first_day FROM recorded),
      'pageViews', CASE WHEN (SELECT traffic_first_day FROM recorded) <= today
        THEN (SELECT coalesce(sum(total), 0) FROM page_views_by_day) END,
      'daily', (SELECT jsonb_agg(to_jsonb(daily) ORDER BY day) FROM daily),
      'raceDistribution', (SELECT coalesce(jsonb_agg(to_jsonb(distribution) ORDER BY players), '[]'::jsonb) FROM distribution),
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
