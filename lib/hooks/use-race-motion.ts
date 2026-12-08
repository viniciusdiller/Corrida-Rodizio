"use client";

import { useEffect, useRef, useState } from "react";
import type { Participant } from "@/types/database";

const RACE_IDLE_MS = 30 * 60 * 1000;
const LEAD_NOTICE_MS = 2000;
const LIVE_SCORE_WINDOW_MS = 8000;

type ScoreSnapshot = {
  raceId: string;
  scores: Map<string, number>;
  leaderId: string | null;
};

function animationStorageKey(viewerLoginCode?: string | null) {
  const account = (viewerLoginCode ?? localStorage.getItem("rodizio-race-login"))?.trim().toUpperCase();
  return account ? `rodizio-race:animations:user:${account}` : "rodizio-race:animations:guest";
}

export function useRaceMotion({
  raceId,
  participants,
  lastScoreAt,
  viewerLoginCode,
  demo = false,
}: {
  raceId: string | null;
  participants: Participant[];
  lastScoreAt?: string | null;
  viewerLoginCode?: string | null;
  demo?: boolean;
}) {
  const [preference, setPreference] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [observed, setObserved] = useState<{ raceId: string; scoredAt: number } | null>(null);
  const [notice, setNotice] = useState<{ raceId: string; player: Participant; scoredAt: number } | null>(null);
  const [moving, setMoving] = useState(false);
  const previous = useRef<ScoreSnapshot | null>(null);
  const enabled = preference && !reducedMotion;
  const persistedAt = lastScoreAt ? Date.parse(lastScoreAt) || 0 : 0;
  const activityAt = Math.max(persistedAt, observed?.raceId === raceId ? observed.scoredAt : 0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const refresh = () => setReducedMotion(media.matches);
    refresh();
    media.addEventListener("change", refresh);
    try {
      setPreference(localStorage.getItem(animationStorageKey(viewerLoginCode)) !== "0");
    } catch {
      setPreference(true);
    }
    return () => media.removeEventListener("change", refresh);
  }, [viewerLoginCode]);

  useEffect(() => {
    if (!raceId || participants.length === 0) {
      previous.current = null;
      return;
    }

    const scores = new Map(participants.map((player) => [player.id, player.items_eaten]));
    const highest = Math.max(0, ...scores.values());
    const leaders = participants.filter((player) => player.items_eaten === highest);
    const leader = highest > 0 && leaders.length === 1 ? leaders[0] : null;
    const before = previous.current?.raceId === raceId ? previous.current : null;
    const now = Date.now();

    previous.current = { raceId, scores, leaderId: leader?.id ?? before?.leaderId ?? null };

    if (!before) {
      if (demo && highest > 0) setObserved({ raceId, scoredAt: now });
      return;
    }

    const changed = participants.some((player) =>
      before.scores.has(player.id) && before.scores.get(player.id) !== player.items_eaten,
    );

    setNotice((current) => current?.raceId === raceId && current.player.id !== leader?.id ? null : current);
    if (!changed) return;
    // Use the database event time when present so a late reconnect cannot restart an idle race.
    const scoredAt = !demo && persistedAt ? persistedAt : now;
    setObserved({ raceId, scoredAt });

    const sameLeader = leader?.id === before.leaderId;
    const leaderScored = leader && before.scores.has(leader.id)
      && leader.items_eaten > (before.scores.get(leader.id) ?? 0);
    if (!demo && leader && before.leaderId && !sameLeader && leaderScored && now - scoredAt < LIVE_SCORE_WINDOW_MS) {
      setNotice({ raceId, player: leader, scoredAt: now });
    }
  }, [raceId, participants, persistedAt, demo]);

  useEffect(() => {
    const expiresAt = activityAt + RACE_IDLE_MS;
    const update = () => setMoving(Boolean(raceId && enabled && activityAt && Date.now() < expiresAt));
    update();
    const timeout = window.setTimeout(update, Math.max(0, expiresAt - Date.now()));
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener("visibilitychange", update);
    };
  }, [activityAt, raceId, enabled]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), LEAD_NOTICE_MS);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  function toggle() {
    const next = !preference;
    setPreference(next);
    try {
      localStorage.setItem(animationStorageKey(viewerLoginCode), next ? "1" : "0");
    } catch {
      // The preference still applies for this visit.
    }
  }

  return {
    enabled,
    reducedMotion,
    moving: enabled && moving,
    toggle,
    leadChange: notice?.raceId === raceId ? notice : null,
  };
}

export type RaceMotion = ReturnType<typeof useRaceMotion>;
