ALTER TABLE public.races ADD COLUMN last_score_at timestamptz;

CREATE FUNCTION rodizio_analytics.record_race_score_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.races
  SET last_score_at = greatest(last_score_at, clock_timestamp())
  WHERE id = NEW.race_id AND is_active;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION rodizio_analytics.record_race_score_activity() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER record_race_score_update
AFTER UPDATE OF items_eaten ON public.participants
FOR EACH ROW
WHEN (OLD.items_eaten IS DISTINCT FROM NEW.items_eaten)
EXECUTE FUNCTION rodizio_analytics.record_race_score_activity();

CREATE TRIGGER record_race_score_insert
AFTER INSERT ON public.participants
FOR EACH ROW
WHEN (NEW.items_eaten > 0)
EXECUTE FUNCTION rodizio_analytics.record_race_score_activity();

NOTIFY pgrst, 'reload schema';
