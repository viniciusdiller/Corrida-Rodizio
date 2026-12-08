export const RACE_SPEED_BOOST_MS = 1000;

export function raceSpeedBoost(startedAt: number | null, now: number) {
  if (startedAt === null) return 0;
  const progress = Math.min(1, Math.max(0, (now - startedAt) / RACE_SPEED_BOOST_MS));
  return 1 - progress * progress * (3 - 2 * progress);
}
