"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Trophy, UserRound, Zap, ZapOff } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/contexts/language-context";
import { getAvatarUrl, isGifAvatar, isImageAvatar } from "@/lib/utils/avatars";
import type { Participant } from "@/types/database";

const TEAM_COLORS: Record<string, string> = {
  AZUL: "text-blue-300",
  VERMELHA: "text-red-300",
  VERDE: "text-emerald-300",
  AMARELA: "text-yellow-300",
};

type ScoreBurst = { id: number; gain: number };

interface RaceTrackProps {
  participants: Participant[];
  isTeamMode: boolean;
  viewerLoginCode?: string | null;
}

function animationStorageKey(viewerLoginCode?: string | null) {
  const login = viewerLoginCode || window.localStorage.getItem("rodizio-race-login");
  const account = login?.trim().toUpperCase();
  return account ? `rodizio-race:animations:user:${account}` : "rodizio-race:animations:guest";
}

function RunnerAvatar({ avatar, animate }: { avatar: string | null; animate: boolean }) {
  const needsStillFrame = Boolean(avatar && isGifAvatar(avatar) && !animate);
  const [still, setStill] = useState<{ avatar: string; url: string } | null>(null);

  useEffect(() => {
    if (!avatar || !needsStillFrame || still?.avatar === avatar) return;

    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, 0, 0);
      setStill({ avatar, url: canvas.toDataURL("image/png") });
    };
    image.src = getAvatarUrl(avatar);
    return () => { image.onload = null; };
  }, [avatar, needsStillFrame, still]);

  const src = needsStillFrame ? (still?.avatar === avatar ? still?.url : null)
    : avatar && isImageAvatar(avatar) ? getAvatarUrl(avatar) : null;

  return (
    <span className="race-runner-avatar grid size-10 shrink-0 place-items-center sm:size-12" aria-hidden="true">
      {src ? <img src={src} alt="" className="size-full object-contain" />
        : <UserRound className="size-5 text-zinc-300" />}
    </span>
  );
}

export function RaceTrack({ participants, isTeamMode, viewerLoginCode }: RaceTrackProps) {
  const { t } = useLanguage();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [motionPreference, setMotionPreference] = useState(false);
  const animate = motionPreference && !prefersReducedMotion;
  const [bursts, setBursts] = useState<Record<string, ScoreBurst>>({});
  const previousScores = useRef(new Map<string, number>());
  const burstId = useRef(0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const refresh = () => {
      setPrefersReducedMotion(media.matches);
      if (media.matches) setBursts({});
    };
    refresh();
    media.addEventListener("change", refresh);
    try {
      setMotionPreference(localStorage.getItem(animationStorageKey(viewerLoginCode)) !== "0");
    } catch {
      setMotionPreference(true);
    }
    return () => media.removeEventListener("change", refresh);
  }, [viewerLoginCode]);

  useEffect(() => {
    const scores = new Map(participants.map((player) => [player.id, player.items_eaten]));
    const gains: Record<string, ScoreBurst> = {};
    if (animate) {
      for (const [id, score] of scores) {
        const previous = previousScores.current.get(id);
        if (previous !== undefined && score > previous) {
          gains[id] = { id: ++burstId.current, gain: score - previous };
        }
      }
    }
    previousScores.current = scores;
    if (Object.keys(gains).length) setBursts((current) => ({ ...current, ...gains }));
  }, [participants, animate]);

  const scores = participants.map((player) => player.items_eaten);
  const lead = Math.max(0, ...scores);
  const trailingScore = scores.length ? Math.min(...scores) : 0;
  const range = lead - trailingScore || 1;
  const lanes = [...participants].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));

  function toggleMotion() {
    const next = !motionPreference;
    setMotionPreference(next);
    if (!next) setBursts({});
    try {
      localStorage.setItem(animationStorageKey(viewerLoginCode), next ? "1" : "0");
    } catch {
      // The control still works for this visit if browser storage is blocked.
    }
  }

  return (
    <div className="race-track min-w-0 space-y-3" data-motion={animate}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <button
          type="button"
          aria-pressed={animate}
          disabled={prefersReducedMotion}
          title={prefersReducedMotion ? t.room.animations_reduced_motion : undefined}
          onClick={toggleMotion}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-muted px-3 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          {animate ? <Zap aria-hidden="true" className="size-3.5 text-primary" />
            : <ZapOff aria-hidden="true" className="size-3.5" />}
          {animate ? t.room.animations_enabled : t.room.animations_disabled}
        </button>
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground tabular-nums">
          {t.room.track_leader_score.replace("{score}", String(lead))}
        </span>
      </div>

      <Card className="relative isolate overflow-hidden border border-zinc-700 bg-[#202022] py-0 text-white">
        <div className="race-road-texture pointer-events-none absolute inset-y-0 -right-[60px] left-0" aria-hidden="true" />
        <div className="race-finish-line pointer-events-none absolute inset-y-0 right-0 w-6 sm:w-9" aria-hidden="true" />
        <div className="relative divide-y divide-white/10 py-3 pl-2 pr-7 sm:pl-3 sm:pr-10">
          {lanes.map((player, index) => {
            const leader = player.items_eaten === lead && lead > 0;
            const progress = (player.items_eaten - trailingScore) / range;
            const burst = animate ? bursts[player.id] : undefined;

            return (
              <div key={player.id} className="@container relative h-[4.25rem] sm:h-[4.75rem]">
                <div
                  className="race-runner absolute inset-y-0 left-0 flex items-center justify-end gap-1.5 px-1"
                  style={{ "--race-progress": progress, "--race-stride-delay": `${index * -90}ms` } as CSSProperties}
                >
                  <div className="relative z-10 min-w-0 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {leader && <Trophy aria-hidden="true" className="size-3 shrink-0 text-amber-300" />}
                      {player.is_vip && <span aria-hidden="true" className="shrink-0 text-[10px]">💎</span>}
                      <span className={`truncate text-xs font-bold ${isTeamMode && player.team ? TEAM_COLORS[player.team] ?? "" : ""}`}>
                        {player.name}
                      </span>
                    </div>
                    <span className={`text-sm font-bold tabular-nums ${leader ? "text-amber-200" : "text-zinc-200"}`}>
                      {player.items_eaten}
                    </span>
                  </div>
                  <span className="relative shrink-0">
                    {animate && player.items_eaten > 10 && (
                      <span className="race-speed-lines pointer-events-none" aria-hidden="true" />
                    )}
                    <RunnerAvatar avatar={player.avatar} animate={animate} />
                    {burst && (
                      <span
                        key={burst.id}
                        aria-hidden="true"
                        className="race-score-gain pointer-events-none absolute -top-2 left-1/2 z-10 rounded-full bg-amber-200 px-1.5 text-xs font-bold text-zinc-950"
                        onAnimationEnd={() => {
                          setBursts((current) => {
                            if (current[player.id]?.id !== burst.id) return current;
                            const next = { ...current };
                            delete next[player.id];
                            return next;
                          });
                        }}
                      >
                        +{burst.gain}
                      </span>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
