import type { Participant } from "@/types/database";

export function compareParticipantRank(a: Participant, b: Participant) {
  const scoreDifference = b.items_eaten - a.items_eaten;
  if (scoreDifference !== 0) return scoreDifference;

  // Match the Hall of Fame tie-breaker. The most recent update ranks first.
  const updatedDifference = new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  if (updatedDifference !== 0) return updatedDifference;

  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
}
