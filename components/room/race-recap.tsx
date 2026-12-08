"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/contexts/language-context";
import { raceExtras } from "@/lib/i18n/race-extras";
import type { RaceHighlights } from "@/lib/utils/race-recap";
import type { Participant, Race } from "@/types/database";
import { ShareStoryButton } from "./share-story-button";

export function RaceRecap({ race, participants, maxScore, getItemLabel }: {
  race: Race;
  participants: Participant[];
  maxScore: number;
  getItemLabel: (count: number) => string;
}) {
  const { language } = useLanguage();
  const copy = raceExtras[language];
  const [highlights, setHighlights] = useState<RaceHighlights | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      controller.abort();
      setLoading(false);
    }, 8000);
    setLoading(true);
    setHighlights(null);
    async function load() {
      try {
        const response = await fetch(`/api/races/recap/${encodeURIComponent(race.room_code)}`, { signal: controller.signal });
        if (!response.ok) return;
        const data = await response.json() as { highlights: RaceHighlights | null };
        if (!controller.signal.aborted) setHighlights(data.highlights);
      } catch {
        // Final scores are available in the room even if highlights cannot load.
      } finally {
        window.clearTimeout(timeout);
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [race.room_code, race.ended_at]);

  const metrics = highlights ? [
    { label: copy.leadChanges, value: String(highlights.leadChanges) },
    ...([
      [copy.closest, highlights.closestLeadChange],
      [copy.comeback, highlights.biggestComeback],
    ] as const).flatMap(([label, moment]) =>
      moment ? [{ label, value: `${moment.name} · ${moment.gap} ${getItemLabel(moment.gap)}` }] : [],
    ),
  ] : [];

  return (
    <section aria-label={copy.recap} className="space-y-3">
      {metrics.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-4">
          <h2 className="font-bold">{copy.recap}</h2>
          <dl className="mt-2 divide-y divide-border">
            {metrics.map(({ label, value }) => (
              <div key={label} className="grid gap-1 py-2 text-sm sm:grid-cols-2 sm:items-baseline">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="break-words font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <ShareStoryButton
        race={race}
        participants={participants}
        maxScore={maxScore}
        getItemLabel={getItemLabel}
        metrics={metrics}
        preparing={loading}
      />
    </section>
  );
}
