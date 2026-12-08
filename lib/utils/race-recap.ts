export type RaceHighlight = { name: string; gap: number };

export type RaceHighlights = {
  leadChanges: number;
  closestLeadChange: RaceHighlight | null;
  biggestComeback: RaceHighlight | null;
};

export type RaceHistory = {
  players: { id: string; name: string; score: number }[];
  events: { playerId: string; before: number; after: number }[];
};

export function summarizeRace({ players, events }: RaceHistory): RaceHighlights | null {
  if (players.length < 2 || !events.length || events.length > 5000) return null;

  const scores = new Map(players.map((player) => [player.id, player.score]));
  const names = new Map(players.map((player) => [player.id, player.name]));
  const baselines = new Set<string>();
  for (const event of events) {
    if (!scores.has(event.playerId) || baselines.has(event.playerId)) continue;
    scores.set(event.playerId, event.before);
    baselines.add(event.playerId);
  }
  if (!baselines.size) return null;

  const currentLead = () => {
    let leader: string | null = null;
    let first = 0;
    let second = 0;
    for (const [id, score] of scores) {
      if (score > first) {
        second = first;
        first = score;
        leader = id;
      } else if (score > second) {
        second = score;
      }
    }
    return { leader: first > second ? leader : null, first, margin: first - second };
  };

  const initialLead = currentLead();
  let lastLeader = initialLead.leader;
  let previousLeader = lastLeader;
  let leadChanges = 0;
  let closestLeadChange: RaceHighlight | null = null;
  let biggestComeback: RaceHighlight | null = null;
  const deficits = new Map<string, number>();
  for (const [id, score] of scores) deficits.set(id, initialLead.first - score);

  for (const event of events) {
    if (!scores.has(event.playerId)) continue;
    scores.set(event.playerId, event.after);
    const { leader, first, margin } = currentLead();

    if (leader && leader !== lastLeader) {
      const name = names.get(leader) ?? "";
      if (lastLeader) {
        leadChanges++;
        if (!closestLeadChange || margin < closestLeadChange.gap) closestLeadChange = { name, gap: margin };
      }
      lastLeader = leader;
    }
    if (leader && leader !== previousLeader) {
      const deficit = deficits.get(leader) ?? 0;
      if (deficit && (!biggestComeback || deficit > biggestComeback.gap)) {
        biggestComeback = { name: names.get(leader) ?? "", gap: deficit };
      }
      deficits.set(leader, 0);
    }
    previousLeader = leader;

    for (const [id, score] of scores) {
      if (id !== leader) deficits.set(id, Math.max(deficits.get(id) ?? 0, first - score));
    }
  }

  return { leadChanges, closestLeadChange, biggestComeback };
}
