"use client";

import { UserRound } from "lucide-react";
import { useLayoutEffect, useMemo, useRef } from "react";
import { useLanguage } from "@/contexts/language-context";
import { getAvatarUrl, isImageAvatar } from "@/lib/utils/avatars";
import { compareParticipantRank } from "@/lib/utils/participant-rank";
import type { Participant } from "@/types/database";

export function RaceStandings({
  participants,
  currentParticipantId,
  getItemLabel,
}: {
  participants: Participant[];
  currentParticipantId: string | null;
  getItemLabel: (count: number) => string;
}) {
  const { t } = useLanguage();
  const ranked = useMemo(() => [...participants].sort(compareParticipantRank), [participants]);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const positions = useRef(new Map<string, number>());
  const animations = useRef(new WeakMap<HTMLTableRowElement, Animation>());

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const rows = [...body.rows];
    const nextPositions = new Map<string, number>();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    for (const row of rows) {
      const id = row.dataset.player;
      if (!id) continue;
      const top = row.offsetTop;
      nextPositions.set(id, top);
      const previous = positions.current.get(id);
      const running = animations.current.get(row);
      const transform = running?.playState === "running" ? getComputedStyle(row).transform : "none";
      const remainingOffset = transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
      running?.cancel();
      if (previous === undefined || reduceMotion || (previous === top && !remainingOffset)) continue;

      const offset = previous - top + remainingOffset;
      const animation = row.animate(
        [{ transform: `translateY(${offset}px)` }, { transform: "translateY(0)" }],
        { duration: 340, easing: "cubic-bezier(0.2, 0.75, 0.25, 1)" },
      );
      animations.current.set(row, animation);
    }

    positions.current = nextPositions;
  }, [ranked]);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-surface">
      <table className="w-full table-fixed text-left" aria-label={t.room.standings}>
        <thead className="border-b border-border bg-muted/55 text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="w-12 py-3 text-center font-semibold sm:w-16">
              <span aria-hidden="true">#</span>
              <span className="sr-only">{t.room.standings_position}</span>
            </th>
            <th scope="col" className="py-3 font-semibold">{t.room.name_short}</th>
            <th scope="col" className="w-24 py-3 pr-4 text-right font-semibold sm:w-32 sm:pr-5">{t.room.standings_score}</th>
          </tr>
        </thead>
        <tbody ref={bodyRef} className="divide-y divide-border">
          {ranked.map((player, index) => {
            const isLeader = index === 0;
            const isCurrentPlayer = player.id === currentParticipantId;
            return (
              <tr key={player.id} data-player={player.id} className={`transition-colors ${isLeader ? "bg-primary/5" : "bg-card"}`}>
                <td className="px-1 text-center">
                  <span className={`inline-grid size-7 place-items-center rounded-lg text-xs font-semibold tabular-nums ${isLeader ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                    {index + 1}
                  </span>
                </td>
                <th scope="row" className="py-3 pr-2 text-sm sm:text-base">
                  <span className="flex items-center gap-2 sm:gap-3">
                    <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted sm:size-10" aria-hidden="true">
                      {player.avatar && isImageAvatar(player.avatar) ? (
                        <img src={getAvatarUrl(player.avatar)} alt="" className="size-full object-contain p-0.5" />
                      ) : (
                        <UserRound className="size-4 text-muted-foreground" />
                      )}
                    </span>
                    <span className={`min-w-0 break-words font-semibold leading-snug ${isCurrentPlayer ? "text-primary" : ""}`}>
                      {player.name}
                    </span>
                  </span>
                </th>
                <td className="py-3 pr-4 text-right sm:pr-5">
                  <span key={player.items_eaten} className={`motion-score block text-xl font-bold leading-tight tabular-nums ${isLeader ? "text-primary" : ""}`}>
                    {player.items_eaten}
                  </span>
                  <span className="block text-xs text-muted-foreground">{getItemLabel(player.items_eaten)}</span>
                </td>
              </tr>
            );
          })}
          {ranked.length === 0 && (
            <tr>
              <td colSpan={3} className="px-4 py-8 text-center text-sm text-muted-foreground">{t.room.no_players}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
