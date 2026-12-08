CREATE TABLE rodizio_analytics.race_score_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  race_id uuid NOT NULL REFERENCES public.races(id) ON DELETE CASCADE,
  participant_id uuid NOT NULL,
  score_before integer NOT NULL,
  score_after integer NOT NULL
);

CREATE INDEX race_score_events_race_id_id_idx
  ON rodizio_analytics.race_score_events (race_id, id);

ALTER TABLE rodizio_analytics.race_score_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON rodizio_analytics.race_score_events FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA rodizio_analytics TO service_role;
GRANT SELECT ON rodizio_analytics.race_score_events TO service_role;

CREATE OR REPLACE FUNCTION rodizio_analytics.record_race_score_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.races
  SET last_score_at = greatest(last_score_at, clock_timestamp())
  WHERE id = NEW.race_id AND is_active;

  IF FOUND THEN
    INSERT INTO rodizio_analytics.race_score_events (race_id, participant_id, score_before, score_after)
    VALUES (
      NEW.race_id,
      NEW.id,
      CASE WHEN TG_OP = 'INSERT' THEN 0 ELSE COALESCE(OLD.items_eaten, 0) END,
      COALESCE(NEW.items_eaten, 0)
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE FUNCTION public.get_finished_race_history(p_room_code text)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'players', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'score', p.items_eaten))
      FROM public.participants AS p
      WHERE p.race_id = r.id
    ), '[]'::jsonb),
    'events', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('playerId', e.participant_id, 'before', e.score_before, 'after', e.score_after) ORDER BY e.id)
      FROM (
        SELECT id, participant_id, score_before, score_after
        FROM rodizio_analytics.race_score_events
        WHERE race_id = r.id
        ORDER BY id
        LIMIT 5001
      ) AS e
    ), '[]'::jsonb)
  )
  FROM public.races AS r
  WHERE r.room_code = p_room_code AND NOT r.is_active
$$;

REVOKE ALL ON FUNCTION public.get_finished_race_history(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_finished_race_history(text) TO service_role;

NOTIFY pgrst, 'reload schema';
