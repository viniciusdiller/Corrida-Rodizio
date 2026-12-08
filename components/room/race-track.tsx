"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Participant } from "@/types/database";
import { Card } from "@/components/ui/card";
import { isImageAvatar } from "@/lib/utils/avatars";
import { Gem, Trophy, Zap, ZapOff } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import type { RaceMotion } from "@/lib/hooks/use-race-motion";
import { RaceSpeedTail } from "@/components/room/race-speed-tail";
import { RaceAvatar } from "@/components/room/race-avatar";

const TEAM_COLORS: Record<string, string> = {
  AZUL: "text-blue-400",
  VERMELHA: "text-red-400",
  VERDE: "text-emerald-400",
  AMARELA: "text-yellow-400",
};

type ScoreEffect = {
  id: number;
  diff: number;
  startedAt: number;
};

interface RaceTrackProps {
  participants: Participant[];
  isTeamMode: boolean;
  motion: RaceMotion;
  presentation?: boolean;
  visibleRunnerIds?: string[];
}

export function RaceTrack({
  participants,
  isTeamMode,
  motion,
  presentation = false,
  visibleRunnerIds,
}: RaceTrackProps) {
  const { enabled: enableAnimations, moving, reducedMotion: prefersReducedMotion } = motion;
  const { t } = useLanguage();

  const [effectTrigger, setEffectTrigger] = useState<
    Record<string, ScoreEffect>
  >({});

  const prevScoresRef = useRef<Record<string, number>>({});
  const burstId = useRef(0);

  const scores = participants.map((player) => Math.max(0, player.items_eaten));
  const currentMax = Math.max(0, ...scores);
  const hasOutrightLeader = scores.filter((score) => score === currentMax).length === 1;
  const trackStart = scores.length ? Math.min(...scores) / 3 : 0;
  const trackScoreSpan = Math.max(12, currentMax + 2 - trackStart);

  const compact = presentation && participants.length > 3;
  const sortedByEntry = [...participants].sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );
  const visibleRunners = visibleRunnerIds
    ? visibleRunnerIds.flatMap((id) => sortedByEntry.find((runner) => runner.id === id) ?? [])
    : sortedByEntry;


  useEffect(() => {
    const nextScores: Record<string, number> = {};
    const gains: Record<string, ScoreEffect> = {};

    for (const player of participants) {
      const previous = prevScoresRef.current[player.id];
      nextScores[player.id] = player.items_eaten;
      if (!enableAnimations || previous === undefined || player.items_eaten <= previous
        || (visibleRunnerIds && !visibleRunnerIds.includes(player.id))) continue;
      gains[player.id] = {
        id: ++burstId.current,
        diff: player.items_eaten - previous,
        startedAt: performance.now(),
      };
    }

    prevScoresRef.current = nextScores;
    if (visibleRunnerIds || Object.keys(gains).length) {
      setEffectTrigger((previous) => {
        const retained = visibleRunnerIds
          ? Object.fromEntries(Object.entries(previous).filter(([id]) => visibleRunnerIds.includes(id)))
          : previous;
        return { ...retained, ...gains };
      });
    }
  }, [participants, enableAnimations, visibleRunnerIds]);

  const targetSpeed = moving ? 45 + 110 * (1 - Math.exp(-currentMax * 0.095)) : 0;
  const roadRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [runnerGutter, setRunnerGutter] = useState(0);
  const speedRef = useRef(0);
  const offsetRef = useRef(0);

  useEffect(() => {
    if (!enableAnimations) setEffectTrigger({});
  }, [enableAnimations]);

  useEffect(() => {
    const road = roadRef.current;
    if (!road) return;
    if (!enableAnimations) {
      speedRef.current = 0;
      return;
    }
    if (!targetSpeed && speedRef.current < 0.5) return;

    let raf = 0;
    let lastFrame: number | null = null;
    function tick(time: number) {
      if (lastFrame !== null && road) {
        const elapsed = Math.min((time - lastFrame) / 1000, 0.05);
        speedRef.current += (targetSpeed - speedRef.current) * (1 - Math.exp(-4 * elapsed));
        offsetRef.current = (offsetRef.current + speedRef.current * elapsed) % 60;
        road.style.transform = `translateX(${-offsetRef.current}px)`;
      }
      lastFrame = time;
      if (targetSpeed || speedRef.current >= 0.5) raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enableAnimations, targetSpeed]);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track || compact) return;

    const runners = [...track.querySelectorAll<HTMLDivElement>(".race-runner")];
    const measure = () => {
      // Allow room for the trophy even before a runner takes the lead.
      setRunnerGutter(Math.max(0, ...runners.map((runner) =>
        runner.offsetWidth + (runner.dataset.leader === "true" ? 0 : 16),
      )));
    };

    const observer = new ResizeObserver(measure);
    runners.forEach((runner) => observer.observe(runner));
    measure();
    return () => observer.disconnect();
  }, [participants, compact]);

  return (
    <div className={`space-y-3 w-full overflow-hidden ${compact ? "race-track-compact" : ""}`} data-race-moving={moving}>
      <style jsx global>{`
        .race-track-compact {
          --race-tv-lane-height: clamp(2.5rem, (100dvh - 22rem) / 9, 4.5rem);
        }
        .race-track-compact [data-slot="card"] {
          padding-block: 0;
        }
        .race-track-compact .race-track-lane {
          height: var(--race-tv-lane-height);
        }
        .race-track-compact .race-runner-name {
          max-width: min(18cqw, 8rem);
          font-size: clamp(0.7rem, 1.4vw, 1.15rem);
        }
        .race-track-compact .race-track-avatar,
        .race-track-compact .race-track-avatar :is(img, canvas:not(.race-speed-trail), .race-avatar-placeholder) {
          height: min(3.25rem, var(--race-tv-lane-height) - 0.4rem);
          max-width: min(16cqw, 5.25rem);
        }
        .race-track-compact .race-avatar-placeholder {
          min-width: 0;
          aspect-ratio: 1;
        }
        @keyframes run-bounce {
          0%,
          100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-3px) rotate(3deg);
          }
        }
        .animate-avatar {
          animation: run-bounce 0.6s infinite ease-in-out;
        }

        /* Floating Number (+1) */
        @keyframes float-up {
          0% {
            opacity: 0;
            transform: translateY(0) scale(0.5);
          }
          20% {
            opacity: 1;
            transform: translateY(-10px) scale(1.2);
          }
          100% {
            opacity: 0;
            transform: translateY(-40px) scale(1);
          }
        }
        .animate-float {
          animation: float-up 1s ease-out forwards;
        }

        /* Shake/Pop Effect (Mantido!) */
        @keyframes pop-shake {
          0% {
            transform: scale(1);
          }
          40% {
            transform: scale(1.3) rotate(-5deg);
          }
          60% {
            transform: scale(1.3) rotate(5deg);
          }
          100% {
            transform: scale(1);
          }
        }
        .animate-pop {
          animation: pop-shake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
        }

        /* Dust at feet (Poeira contínua) */
        @keyframes dust-puff {
          0% {
            opacity: 0;
            transform: translateX(0) scale(0.5);
          }
          50% {
            opacity: 0.5;
            transform: translateX(-10px) scale(1);
          }
          100% {
            opacity: 0;
            transform: translateX(-20px) scale(0.2);
          }
        }
        .animate-dust {
          animation: dust-puff 0.5s infinite linear;
        }
      `}</style>

      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          aria-pressed={enableAnimations}
          disabled={prefersReducedMotion}
          title={prefersReducedMotion ? t.room.animations_reduced_motion : undefined}
          onClick={motion.toggle}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-muted/75 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-muted-foreground transition hover:text-foreground"
        >
          {enableAnimations ? (
            <Zap className="size-3 shrink-0 fill-yellow-500 text-yellow-500" />
          ) : (
            <ZapOff className="h-3 w-3" />
          )}
          {enableAnimations
            ? t.room.animations_enabled
            : t.room.animations_disabled}
        </button>

        <div className="text-[9px] font-bold text-muted-foreground uppercase bg-muted/50 px-2 py-0.5 rounded-full">
          {t.room.track_leader_score.replace("{score}", String(currentMax))}
        </div>
      </div>

      <Card className="relative overflow-hidden border-none shadow-xl bg-[#1a1a1a]">
        <div className="absolute top-0 left-0 right-0 h-1 bg-[repeating-linear-gradient(45deg,#ef4444,#ef4444_8px,#fff_8px,#fff_16px)] opacity-30" />
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-[repeating-linear-gradient(45deg,#ef4444,#ef4444_8px,#fff_8px,#fff_16px)] opacity-30" />

        <div
          ref={trackRef}
          className="py-6 pl-2 pr-12 space-y-1 relative min-h-[160px] bg-[#222]"
        >
          <div
            ref={roadRef}
            aria-hidden="true"
            className="race-road-texture pointer-events-none absolute inset-y-0 -right-[60px] left-0"
            style={{
              backgroundImage: "radial-gradient(#444 1px, transparent 1px)",
              backgroundSize: "15px 15px",
              backgroundPosition: "0 20px",
            }}
          />
          <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-white/10 z-0" />

          <div
            className="absolute right-0 top-0 bottom-0 w-8 md:w-12 opacity-20 pointer-events-none"
            style={{
              backgroundImage: `conic-gradient(#fff 0.25turn, #000 0.25turn 0.5turn, #fff 0.5turn 0.75turn, #000 0.75turn)`,
              backgroundSize: "12px 12px",
            }}
          />

          {visibleRunners.map((participant, index) => {
            const progress = (Math.max(0, participant.items_eaten) - trackStart) / trackScoreSpan;
            const isLeader =
              participant.items_eaten === currentMax && currentMax > 0;
            const namePart = participant.name.split(" ")[0];
            const nameLength = namePart.length;
            const nameFontSize = Math.max(7, 12 - Math.floor(nameLength / 5));

            const burstData = effectTrigger[participant.id];
            const burstKey = burstData?.id;
            const diffValue = burstData?.diff || 0;
            const avatar = participant.avatar && isImageAvatar(participant.avatar) ? participant.avatar : null;
            return (
              <div
                key={participant.id}
                className={`race-track-lane @container relative flex h-16 items-center md:h-20 ${presentation ? "lg:h-28" : ""} ${burstKey && enableAnimations ? "race-lane-score" : ""}`}
              >
                <div
                  data-leader={isLeader}
                  className={`race-runner absolute flex w-max items-center gap-1 ${
                    enableAnimations
                      ? "transition-[left] duration-700 ease-[var(--motion-race-ease)]"
                      : ""
                  }`}
                  style={{
                    left: compact
                      ? `calc(${progress * 100}% + min(40cqw, 15rem) * ${1 - progress})`
                      : `calc(${progress * 100}% + min(${runnerGutter}px, 100cqw) * ${1 - progress})`,
                    transform: "translateX(-100%)",
                    zIndex: isLeader ? 20 : 10,
                  }}
                >
                  <div className="relative z-10 flex flex-col p-1 text-right text-white">
                    <span
                      className={`race-runner-name font-black uppercase leading-tight max-w-[100px] md:max-w-[140px] whitespace-normal break-words ${presentation ? "lg:max-w-[240px]" : ""}`}
                      style={compact ? undefined : { fontSize: presentation ? `clamp(${nameFontSize}px, 1.65vw, ${nameFontSize + 12}px)` : `${nameFontSize}px` }}
                    >
                      <span className={`inline-flex items-center justify-end gap-1 ${presentation ? "max-w-full" : ""}`}>
                        {isLeader && (
                          <Trophy aria-hidden="true" className="h-3 w-3 text-yellow-500 fill-yellow-500" />
                        )}
                        {participant.is_vip && (
                          <Gem aria-hidden="true" className="size-3 shrink-0 text-sky-300" />
                        )}
                        <span
                          className={`${presentation ? "min-w-0 [overflow-wrap:anywhere]" : ""} ${isTeamMode && participant.team ? TEAM_COLORS[participant.team] ?? "" : ""}`}
                        >
                          {namePart}
                        </span>
                      </span>
                    </span>
                    <span
                      className={`text-[12px] font-black italic leading-tight ${presentation ? "lg:text-lg" : ""} ${
                        isTeamMode ? "" : "text-primary"
                      }`}
                    >
                      {participant.items_eaten}pts
                    </span>
                  </div>

                  <div
                    className={`race-track-avatar relative isolate shrink-0 w-fit h-12 md:h-14 flex items-center justify-start ${presentation ? "lg:h-[5.5rem] lg:[&_img]:h-[5.5rem] lg:[&_canvas:not(.race-speed-trail)]:h-[5.5rem]" : ""} ${
                      moving ? "animate-avatar" : ""
                    }`}
                    style={{
                      animationDelay: `${index * 0.15}s`,
                    }}
                  >
                    {/* ANIMAÇÃO 1: Poeira */}
                    {moving && (
                      <div className="absolute bottom-1 left-1 w-4 h-4 rounded-full bg-white/20 blur-[2px] animate-dust" />
                    )}

                    {/* ANIMAÇÃO 2: Floating Numbers (+1) */}
                    {enableAnimations && burstKey && (
                      <span
                        key={`float-${burstKey}`}
                        aria-hidden="true"
                        onAnimationEnd={() => {
                          setEffectTrigger((previous) => {
                            if (previous[participant.id]?.id !== burstKey) return previous;
                            const next = { ...previous };
                            delete next[participant.id];
                            return next;
                          });
                        }}
                        className="absolute -top-6 left-1/2 -translate-x-1/2 text-xl font-black text-yellow-400 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] animate-float z-50 pointer-events-none"
                      >
                        +{diffValue}
                      </span>
                    )}

                    {moving && participant.items_eaten > 10 && (
                      <RaceSpeedTail
                        score={participant.items_eaten}
                        boostStartedAt={burstData?.startedAt ?? null}
                        avatar={avatar}
                        leader={isLeader && hasOutrightLeader}
                      />
                    )}

                    {/* AVATAR COM animate-pop, MAS SEM O GLOW (BOLHA) */}
                    <div
                      // AQUI: Só usa animate-pop se estiver no momento do burst. Se não, nenhuma animação de classe.
                      className={`z-10 ${enableAnimations && burstKey ? "animate-pop" : ""}`}
                    >
                      {avatar ? (
                        <RaceAvatar
                          avatar={avatar}
                          moving={moving}
                          boostStartedAt={burstData?.startedAt ?? null}
                        />
                      ) : (
                        <span className="race-avatar-placeholder inline-flex h-12 min-w-12 items-center justify-center rounded-full bg-white/10 px-2 text-lg md:h-14 md:min-w-14" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
