CREATE SCHEMA rodizio_analytics;
REVOKE ALL ON SCHEMA rodizio_analytics FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA rodizio_analytics TO service_role;

CREATE TABLE rodizio_analytics.race_funnel (
  race_id uuid PRIMARY KEY REFERENCES public.races(id) ON DELETE CASCADE,
  room_created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  first_invite_opened_at timestamptz,
  second_player_at timestamptz
);

ALTER TABLE rodizio_analytics.race_funnel ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON rodizio_analytics.race_funnel FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE (first_invite_opened_at) ON rodizio_analytics.race_funnel TO service_role;
CREATE INDEX race_funnel_room_created_at_idx ON rodizio_analytics.race_funnel (room_created_at);

-- Race and player registration still use the existing public tables. Keep the
-- reporting rows private and record milestones through internal triggers.
CREATE FUNCTION rodizio_analytics.track_race_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO rodizio_analytics.race_funnel (race_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION rodizio_analytics.track_race_created() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER track_race_created
AFTER INSERT ON public.races
FOR EACH ROW EXECUTE FUNCTION rodizio_analytics.track_race_created();

CREATE FUNCTION rodizio_analytics.track_second_player()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Serialize concurrent joins until the second-player milestone is recorded.
  PERFORM 1 FROM rodizio_analytics.race_funnel f
  WHERE f.race_id = NEW.race_id AND f.second_player_at IS NULL
  FOR NO KEY UPDATE;

  IF FOUND AND EXISTS (
    SELECT 1 FROM public.participants p WHERE p.race_id = NEW.race_id LIMIT 1 OFFSET 1
  ) THEN
    UPDATE rodizio_analytics.race_funnel f
    SET second_player_at = clock_timestamp()
    WHERE f.race_id = NEW.race_id;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION rodizio_analytics.track_second_player() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER track_second_player
AFTER INSERT ON public.participants
FOR EACH ROW EXECUTE FUNCTION rodizio_analytics.track_second_player();

CREATE FUNCTION public.record_race_invite_open(p_room_code text)
RETURNS void
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  UPDATE rodizio_analytics.race_funnel f
  SET first_invite_opened_at = clock_timestamp()
  FROM public.races r
  WHERE f.race_id = r.id AND r.room_code = p_room_code
    AND r.is_active AND f.first_invite_opened_at IS NULL;
$$;

REVOKE ALL ON FUNCTION public.record_race_invite_open(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_race_invite_open(text) TO service_role;

CREATE FUNCTION public.get_admin_race_funnel(p_days integer)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  first_at timestamptz;
  summary jsonb;
BEGIN
  IF p_days NOT IN (7, 30, 90) THEN
    RAISE EXCEPTION 'Unsupported funnel range' USING ERRCODE = '22023';
  END IF;

  first_at := (((now() AT TIME ZONE 'UTC')::date - (p_days - 1))::timestamp AT TIME ZONE 'UTC');

  SELECT jsonb_build_object(
    'trackedSince', (SELECT min(room_created_at) FROM rodizio_analytics.race_funnel),
    'roomsCreated', count(*),
    'roomsWithInviteOpened', count(first_invite_opened_at),
    'roomsWithSecondPlayer', count(second_player_at),
    'roomsWithSecondPlayerAfterInvite', count(*) FILTER (WHERE second_player_at >= first_invite_opened_at),
    'medianSecondsToSecondPlayer', percentile_cont(0.5) WITHIN GROUP (
      ORDER BY extract(epoch FROM second_player_at - room_created_at)::double precision
    ) FILTER (WHERE second_player_at IS NOT NULL)
  ) INTO summary
  FROM rodizio_analytics.race_funnel
  WHERE p_days IS NULL OR room_created_at >= first_at;

  RETURN summary;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_race_funnel(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_race_funnel(integer) TO service_role;

NOTIFY pgrst, 'reload schema';
