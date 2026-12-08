"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Participant } from "@/types/database";
import { Card } from "@/components/ui/card";
import { getAvatarUrl, isGifAvatar, isImageAvatar } from "@/lib/utils/avatars";
import { Gem, Trophy, Zap, ZapOff } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

const TEAM_COLORS: Record<string, string> = {
  AZUL: "text-blue-400",
  VERMELHA: "text-red-400",
  VERDE: "text-emerald-400",
  AMARELA: "text-yellow-400",
};

// Opções de emojis para as partículas
const DASH_PARTICLES_OPTIONS = ["💨", "🔥", "✨", "⚡", "🌟", "💥"];

// Tipo para armazenar os dados fixos da animação
type BurstEffect = {
  id: number;
  diff: number;
  particles: Array<{
    emoji: string;
    yDir: number;
    rotDir: number;
    delay: number;
  }>;
};

interface RaceTrackProps {
  participants: Participant[];
  isTeamMode: boolean;
  viewerLoginCode?: string | null;
}

const LOGIN_STORAGE_KEY = "rodizio-race-login";
const ANIMATIONS_STORAGE_PREFIX = "rodizio-race:animations";
const GUEST_ANIMATIONS_KEY = `${ANIMATIONS_STORAGE_PREFIX}:guest`;

const getAnimationsStorageKey = (viewerLoginCode?: string | null) => {
  const normalizedViewer = viewerLoginCode?.trim().toUpperCase();
  if (normalizedViewer) {
    return `${ANIMATIONS_STORAGE_PREFIX}:user:${normalizedViewer}`;
  }

  if (typeof window !== "undefined") {
    const storedLogin = localStorage.getItem(LOGIN_STORAGE_KEY);
    const normalizedStoredLogin = storedLogin?.trim().toUpperCase();
    if (normalizedStoredLogin) {
      return `${ANIMATIONS_STORAGE_PREFIX}:user:${normalizedStoredLogin}`;
    }
  }

  return GUEST_ANIMATIONS_KEY;
};

function AvatarImage({
  avatar,
  enableAnimations,
}: {
  avatar: string;
  enableAnimations: boolean;
}) {
  const isGif = isGifAvatar(avatar);
  const [still, setStill] = useState<{ avatar: string; url: string } | null>(null);

  useEffect(() => {
    if (!isGif || enableAnimations || still?.avatar === avatar) {
      return;
    }

    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(image, 0, 0);
      setStill({ avatar, url: canvas.toDataURL("image/png") });
    };
    image.src = getAvatarUrl(avatar);
    return () => { image.onload = null; };
  }, [avatar, enableAnimations, isGif, still]);

  const avatarSrc = !enableAnimations && isGif
    ? (still?.avatar === avatar ? still.url : null)
    : getAvatarUrl(avatar);

  if (!avatarSrc) return <span aria-hidden="true" className="block size-12 md:size-14" />;

  return (
    <img
      src={avatarSrc}
      alt=""
      className="block h-12 md:h-14 w-auto max-w-none object-contain"
    />
  );
}

export function RaceTrack({
  participants,
  isTeamMode,
  viewerLoginCode,
}: RaceTrackProps) {
  const [enableAnimations, setEnableAnimations] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const { t } = useLanguage();

  // Armazena timestamp e as partículas geradas
  const [effectTrigger, setEffectTrigger] = useState<
    Record<string, BurstEffect>
  >({});

  const prevScoresRef = useRef<Record<string, number>>({});
  const burstId = useRef(0);

  const scores = participants.map((p) => p.items_eaten);
  const currentMax = scores.length > 0 ? Math.max(...scores) : 0;
  const currentMin = scores.length > 0 ? Math.min(...scores) : 0;
  const range = currentMax - currentMin || 1;

  const sortedByEntry = [...participants].sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );

  useEffect(() => {
    const nextScores: Record<string, number> = {};
    const gains: Record<string, BurstEffect> = {};

    for (const player of participants) {
      const previous = prevScoresRef.current[player.id];
      nextScores[player.id] = player.items_eaten;
      if (!enableAnimations || previous === undefined || player.items_eaten <= previous) continue;
      gains[player.id] = {
        id: ++burstId.current,
        diff: player.items_eaten - previous,
        particles: Array.from({ length: 4 }, (_, index) => ({
          emoji: DASH_PARTICLES_OPTIONS[Math.floor(Math.random() * DASH_PARTICLES_OPTIONS.length)],
          yDir: (index % 2 === 0 ? -1 : 1) * (10 + Math.random() * 20),
          rotDir: Math.random() * 360,
          delay: Math.random() * 0.18,
        })),
      };
    }

    prevScoresRef.current = nextScores;
    if (Object.keys(gains).length) setEffectTrigger((previous) => ({ ...previous, ...gains }));
  }, [participants, enableAnimations]);

  const trackSpeed = 1.9 / (1 + Math.min(currentMax, 10) / 10);
  const roadRef = useRef<HTMLDivElement | null>(null);
  const [trackWidth, setTrackWidth] = useState(0);
  const [runnerWidths, setRunnerWidths] = useState<Record<string, number>>({});
  const trackRef = useRef<HTMLDivElement | null>(null);
  const runnerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const speedRef = useRef(0);
  const targetSpeedRef = useRef(0);


  useEffect(() => {
    const pixelsPerSecond = 1400 / (trackSpeed * 11);
    targetSpeedRef.current = pixelsPerSecond;
  }, [trackSpeed]);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const refresh = () => {
      let enabled = !reducedMotion.matches;
      try {
        enabled &&= localStorage.getItem(getAnimationsStorageKey(viewerLoginCode)) !== "0";
      } catch {
        // Fall back to the device preference if storage is unavailable.
      }
      setPrefersReducedMotion(reducedMotion.matches);
      setEnableAnimations(enabled);
      if (!enabled) setEffectTrigger({});
    };
    refresh();
    reducedMotion.addEventListener("change", refresh);
    return () => reducedMotion.removeEventListener("change", refresh);
  }, [viewerLoginCode]);

  useEffect(() => {
    const road = roadRef.current;
    if (!enableAnimations || !road) return;

    let raf = 0;
    let lastFrame: number | null = null;
    let offset = 0;
    function tick(time: number) {
      if (lastFrame !== null && road) {
        const elapsed = Math.min((time - lastFrame) / 1000, 0.05);
        speedRef.current += (targetSpeedRef.current - speedRef.current) * (1 - Math.exp(-5 * elapsed));
        offset = (offset + speedRef.current * elapsed) % 60;
        road.style.transform = `translateX(${-offset}px)`;
      }
      lastFrame = time;
      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      road.style.transform = "";
    };
  }, [enableAnimations]);

  useEffect(() => {
    const trackElement = trackRef.current;
    if (!trackElement) return;

    const measure = () => {
      const { paddingLeft, paddingRight } = getComputedStyle(trackElement);
      setTrackWidth(trackElement.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight));
      const widths: Record<string, number> = {};

      participants.forEach((participant) => {
        const element = runnerRefs.current[participant.id];
        if (element) {
          widths[participant.id] = element.offsetWidth;
        }
      });

      setRunnerWidths(widths);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(trackElement);

    participants.forEach((participant) => {
      const element = runnerRefs.current[participant.id];
      if (element) {
        observer.observe(element);
      }
    });

    measure();

    return () => observer.disconnect();
  }, [participants, enableAnimations]);

  const maxRunnerWidth = useMemo(() => {
    const widths = Object.values(runnerWidths);
    if (widths.length === 0) return 0;
    return Math.max(...widths);
  }, [runnerWidths]);

  const minProgressOffset =
    trackWidth > 0 ? Math.min((maxRunnerWidth / trackWidth) * 100, 100) : 0;

  return (
    <div className="space-y-3 w-full overflow-hidden">
      <style jsx global>{`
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

        @keyframes speed-streak {
          0% {
            opacity: 0.2;
            transform: translateX(0) scaleX(0.6);
          }
          50% {
            opacity: 0.6;
            transform: translate(-6px, -2px) scaleX(1);
          }
          100% {
            opacity: 0.2;
            transform: translateX(-10px) scaleX(0.6);
          }
        }
        .animate-streak {
          animation: speed-streak 0.7s infinite ease-in-out;
        }

        /* animate-glow (A BOLHA) FOI REMOVIDA DAQUI */

        /* Partículas Voando (Dash) */
        @keyframes particle-fly {
          0% {
            opacity: 1;
            transform: translate(0, 0) scale(0.5) rotate(0deg);
          }
          100% {
            opacity: 0;
            transform: translate(-60px, var(--y-dir)) scale(1.5)
              rotate(var(--rot-dir));
          }
        }
        .animate-particle {
          animation: particle-fly 0.72s ease-out forwards;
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
          animation: float-up 0.95s ease-out forwards;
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
          onClick={() => {
            const next = !enableAnimations;
            setEnableAnimations(next);
            if (!next) setEffectTrigger({});
            try {
              localStorage.setItem(getAnimationsStorageKey(viewerLoginCode), next ? "1" : "0");
            } catch {
              // The preference still applies for this visit.
            }
          }}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-muted/75 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-muted-foreground transition hover:text-foreground"
        >
          {enableAnimations ? (
            <Zap className="h-3 w-3 text-yellow-500 fill-yellow-500" />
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

          {sortedByEntry.map((participant, index) => {
            const relativeScore = participant.items_eaten - currentMin;
            const progress = Math.min(
              100,
              Math.max(0, (relativeScore / range) * 100),
            );
            const isLeader =
              participant.items_eaten === currentMax && currentMax > 0;
            const namePart = participant.name.split(" ")[0];
            const nameLength = namePart.length;
            const nameFontSize = Math.max(7, 12 - Math.floor(nameLength / 5));

            const burstData = effectTrigger[participant.id];
            const burstKey = burstData?.id;
            const tailProgress = Math.min(1, Math.max(0, (participant.items_eaten - 10) / 8));
            const diffValue = burstData?.diff || 0;
            const anchoredProgress =
              minProgressOffset + (progress / 100) * (100 - minProgressOffset);

            return (
              <div
                key={participant.id}
                className="relative h-16 md:h-20 flex items-center"
              >
                <div
                  ref={(el) => {
                    runnerRefs.current[participant.id] = el;
                  }}
                  className={`race-runner absolute flex items-center gap-1 ${
                    enableAnimations
                      ? "transition-[left] duration-700 ease-[var(--motion-race-ease)]"
                      : ""
                  }`}
                  style={{
                    left: `${anchoredProgress}%`,
                    transform: "translateX(-100%)",
                    zIndex: isLeader ? 20 : 10,
                  }}
                >
                  <div className="flex flex-col p-1 text-right text-white">
                    <span
                      className="font-black uppercase leading-tight max-w-[100px] md:max-w-[140px] whitespace-normal break-words"
                      style={{ fontSize: `${nameFontSize}px` }}
                    >
                      <span className="inline-flex items-center justify-end gap-1">
                        {isLeader && (
                          <Trophy aria-hidden="true" className="h-3 w-3 text-yellow-500 fill-yellow-500" />
                        )}
                        {participant.is_vip && (
                          <Gem aria-hidden="true" className="size-3 shrink-0 text-sky-300" />
                        )}
                        <span
                          className={
                            isTeamMode && participant.team
                              ? (TEAM_COLORS[participant.team] ?? "")
                              : ""
                          }
                        >
                          {namePart}
                        </span>
                      </span>
                    </span>
                    <span
                      className={`text-[12px] font-black italic leading-tight ${
                        isTeamMode ? "" : "text-primary"
                      }`}
                    >
                      {participant.items_eaten}pts
                    </span>
                  </div>

                  <div
                    className={`relative shrink-0 w-fit h-12 md:h-14 flex items-center justify-start ${
                      enableAnimations ? "animate-avatar" : ""
                    }`}
                    style={{
                      animationDelay: `${index * 0.15}s`,
                    }}
                  >
                    {/* ANIMAÇÃO 1: Poeira */}
                    {enableAnimations && (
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

                    {/* ANIMAÇÃO 3: Partículas Fixas */}
                    {enableAnimations && burstData && burstData.particles && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                        {burstData.particles.map((p, i) => (
                          <span
                            key={`part-${burstKey}-${i}`}
                            className="absolute text-sm animate-particle"
                            style={{
                              ["--y-dir" as any]: `${p.yDir}px`,
                              ["--rot-dir" as any]: `${p.rotDir}deg`,
                              animationDelay: `${p.delay}s`,
                              left: "20%",
                            }}
                          >
                            {p.emoji}
                          </span>
                        ))}
                      </div>
                    )}

                    {enableAnimations && participant.items_eaten > 10 && (
                      <span className="race-speed-trail pointer-events-none absolute inset-0" aria-hidden="true">
                        <span
                          className={`pointer-events-none absolute right-full top-[35%] h-2 translate-x-4 rounded-full bg-gradient-to-l ${
                            isLeader
                              ? "from-orange-400/70 via-orange-200/30"
                              : "from-white/40 via-white/10"
                          } to-transparent md:h-2.5 animate-streak -z-10`}
                          style={{ width: `${40 + tailProgress * 60}px` }}
                        />
                        <span
                          className={`pointer-events-none absolute right-full top-1/2 h-1.5 -translate-y-1/2 translate-x-5 rounded-full bg-gradient-to-l ${
                            isLeader
                              ? "from-orange-300/60 via-orange-200/25"
                              : "from-white/30 via-white/10"
                          } to-transparent md:h-2 animate-streak [animation-delay:150ms] -z-10`}
                          style={{ width: `${30 + tailProgress * 50}px` }}
                        />
                        <span
                          className={`pointer-events-none absolute right-full top-[65%] h-1 translate-x-6 rounded-full bg-gradient-to-l ${
                            isLeader
                              ? "from-orange-300/50 via-orange-200/20"
                              : "from-white/20 via-white/10"
                          } to-transparent md:h-1.5 animate-streak [animation-delay:300ms] -z-10`}
                          style={{ width: `${22 + tailProgress * 40}px` }}
                        />
                      </span>
                    )}

                    {/* AVATAR COM animate-pop, MAS SEM O GLOW (BOLHA) */}
                    <div
                      // AQUI: Só usa animate-pop se estiver no momento do burst. Se não, nenhuma animação de classe.
                      className={`z-10 ${enableAnimations && burstKey ? "animate-pop" : ""}`}
                    >
                      {participant.avatar && isImageAvatar(participant.avatar) ? (
                        <AvatarImage
                          avatar={participant.avatar}
                          enableAnimations={enableAnimations}
                        />
                      ) : (
                        <span className="inline-flex h-12 min-w-12 items-center justify-center rounded-full bg-white/10 px-2 text-lg md:h-14 md:min-w-14" />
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
