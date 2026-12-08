"use client";

import { useState, useRef, useEffect } from "react";
import { toBlob } from "html-to-image";
import { Share2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Race, Participant } from "@/types/database";
import { getAvatarUrl, isImageAvatar } from "@/lib/utils/avatars";
import { useLanguage } from "@/contexts/language-context";
import { raceExtras } from "@/lib/i18n/race-extras";
import { getFoodTypeLabel } from "@/lib/utils/food-type";
import { compareParticipantRank } from "@/lib/utils/participant-rank";
import { toast } from "sonner";

const TEAM_OPTIONS = [
  { id: "AZUL", shortLabel: "Azul", pillClass: "bg-blue-500/20 text-blue-300" },
  {
    id: "VERMELHA",
    shortLabel: "Vermelho",
    pillClass: "bg-red-500/20 text-red-300",
  },
  {
    id: "VERDE",
    shortLabel: "Verde",
    pillClass: "bg-emerald-500/20 text-emerald-300",
  },
  {
    id: "AMARELA",
    shortLabel: "Amarelo",
    pillClass: "bg-yellow-500/20 text-yellow-300",
  },
];

interface ShareStoryButtonProps {
  race: Race;
  participants: Participant[];
  maxScore: number;
  getItemLabel: (count: number) => string;
  metrics: { label: string; value: string }[];
  preparing: boolean;
}

export function ShareStoryButton({
  race,
  participants,
  maxScore,
  getItemLabel,
  metrics,
  preparing,
}: ShareStoryButtonProps) {
  const [loading, setLoading] = useState(false);
  const [logoBase64, setLogoBase64] = useState("/logo-big-light.png");
  const storyRef = useRef<HTMLDivElement>(null);
  const { t, language } = useLanguage();
  const copy = raceExtras[language];

  useEffect(() => {
    const loadLogo = async () => {
      try {
        const response = await fetch("/logo-big-light.png");
        const blob = await response.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === "string") {
            setLogoBase64(reader.result);
          }
        };
        reader.readAsDataURL(blob);
      } catch (e) {
        console.error("Erro ao carregar logo para share", e);
      }
    };
    loadLogo();
  }, []);

  const displayParticipants = [...participants].sort(compareParticipantRank);
  const isTied = participants.filter((participant) => participant.items_eaten === maxScore).length > 1;

  const normalizeBrokenImages = (root: HTMLElement) => {
    const images = Array.from(root.querySelectorAll("img"));

    images.forEach((img) => {
      if (!img.complete || !img.naturalWidth) {
        img.src = "/placeholder-user.jpg";
      }
    });
  };

  const waitForStoryImages = async (root: HTMLElement) => {
    const images = Array.from(root.querySelectorAll("img"));

    if (!images.length) return;

    await Promise.all(
      images.map(
        (img) =>
          new Promise<void>((resolve) => {
            let settled = false;
            let timeoutId: ReturnType<typeof setTimeout> | undefined;

            const finish = () => {
              if (settled) return;
              settled = true;
              if (timeoutId) clearTimeout(timeoutId);
              resolve();
            };

            if (img.complete) {
              finish();
              return;
            }

            const onLoad = () => {
              cleanup();
              finish();
            };

            const onError = () => {
              cleanup();
              img.src = "/placeholder-user.jpg";
              finish();
            };

            const cleanup = () => {
              img.removeEventListener("load", onLoad);
              img.removeEventListener("error", onError);
            };

            timeoutId = setTimeout(() => {
              cleanup();
              if (!img.complete || !img.naturalWidth) {
                img.src = "/placeholder-user.jpg";
              }
              finish();
            }, 4000);

            img.addEventListener("load", onLoad, { once: true });
            img.addEventListener("error", onError, { once: true });
          })
      )
    );

    normalizeBrokenImages(root);
  };

  const handleShare = async () => {
    if (!storyRef.current) return;
    setLoading(true);

    try {
      // Pequeno delay para garantir que o DOM esteja estável
      await new Promise((resolve) => setTimeout(resolve, 100));

      await waitForStoryImages(storyRef.current);

      const captureHeight = storyRef.current.scrollHeight;
      const blob = await toBlob(storyRef.current, {
        cacheBust: true,
        pixelRatio: Math.min(3, 4096 / captureHeight),
        backgroundColor: "#09090b",
        width: 450,
        height: captureHeight,
        // Força o carregamento de imagens externas/locais se necessário
        style: {
          visibility: "visible",
          opacity: "1",
        },
      });

      if (!blob) throw new Error("Falha ao gerar imagem");

      const file = new File([blob], "rodizio-race-recap.png", { type: "image/png" });

      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `${copy.recap} · Rodízio Race` });
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") return;
        }
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) toast.error(copy.shareError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        onClick={handleShare}
        disabled={loading || preparing}
        className={`w-full gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white border-0`}
      >
        {loading || preparing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Share2 className="h-4 w-4" />
        )}
        {loading || preparing ? copy.generating : copy.share}
      </Button>

      {/* ELEMENTO ESCONDIDO (Template do Story) */}
      <div aria-hidden="true" className="fixed top-0 left-[-9999px] opacity-0 pointer-events-none">
        <div
          ref={storyRef}
          className="w-[450px] bg-zinc-950 text-white px-6 pb-5 pt-4 flex flex-col items-center justify-between relative overflow-hidden font-sans"
        >
          {/* Fundo Decorativo */}
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,rgba(249,115,22,0.15),transparent_60%)] z-0" />
          <div className="absolute bottom-0 right-0 w-full h-1/2 bg-[radial-gradient(circle_at_100%_100%,rgba(59,130,246,0.1),transparent_50%)] z-0" />

          {/* CABEÇALHO: Compactado (pt-4, gap-2, logo w-36) */}
          <div className="w-full flex flex-col items-center gap-2 z-10 pt-4">
            {/* Usa o Base64 aqui */}
            <img
              src={logoBase64}
              alt="Rodízio Race"
              className="w-36 object-contain drop-shadow-2xl"
              crossOrigin="anonymous"
            />

            <div className="text-center">
              <h2 className="text-2xl font-black italic tracking-tighter uppercase text-white drop-shadow-md">
                {copy.recap}
              </h2>
              <div className="inline-block mt-1 px-4 py-0.5 bg-white/10 rounded-full border border-white/10 backdrop-blur-md">
                <p className="text-orange-200 text-xs font-bold">
                  {getFoodTypeLabel(race.food_type, language)} · {t.common.room} {race.room_code}
                </p>
              </div>
            </div>
          </div>

          {metrics.length > 0 && (
            <dl className="z-10 my-4 w-full space-y-1 rounded-xl border border-orange-400/30 bg-zinc-900/80 p-3 text-xs">
              {metrics.map(({ label, value }) => (
                <div key={label} className="grid grid-cols-2 gap-3">
                  <dt className="text-zinc-300">{label}</dt>
                  <dd className="break-words text-right font-bold text-orange-200">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="z-10 mt-2 w-full space-y-2">
            {displayParticipants.map((p, i) => {
              const isWinner = p.items_eaten === maxScore && maxScore > 0;
              const team = TEAM_OPTIONS.find((t) => t.id === p.team);

              return (
                <div
                  key={p.id}
                  className={`relative overflow-hidden flex items-center justify-between p-2.5 rounded-xl border-2 shadow-lg ${
                    isWinner
                      ? "border-orange-500 bg-gradient-to-r from-orange-500/20 to-orange-900/20 scale-105 z-20"
                      : "border-white/5 bg-zinc-900/80 backdrop-blur-sm"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5 z-10">
                    <div className="text-2xl font-black italic w-6 text-center opacity-50">
                      #{i + 1}
                    </div>

                    <div className="relative shrink-0">
                      {p.avatar && isImageAvatar(p.avatar) ? (
                        <img
                          src={getAvatarUrl(p.avatar)}
                          alt=""
                          className="h-9 w-9 object-contain drop-shadow-md"
                          crossOrigin="anonymous"
                        />
                      ) : (
                        <span className="inline-block h-9 w-9 rounded-full bg-white/10" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p
                        className={`flex min-w-0 items-center gap-2 text-base font-bold leading-tight ${isWinner ? "text-white" : "text-zinc-200"}`}
                      >
                        <span className="min-w-0 [overflow-wrap:anywhere]">{p.name}</span>
                        {race.is_team_mode && team && (
                          <span
                            className={`text-[8px] px-1.5 py-0.5 rounded uppercase ${team.pillClass}`}
                          >
                            {team.shortLabel}
                          </span>
                        )}
                      </p>
                      {isWinner && (
                        <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-orange-200">
                          {isTied ? copy.tied : copy.winner}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-right z-10 pl-2">
                    <p
                      className={`text-xl font-black leading-none ${isWinner ? "text-orange-400" : "text-white"}`}
                    >
                      {p.items_eaten}
                    </p>
                    <p className="text-[7px] uppercase font-bold text-zinc-500 mt-0.5">
                      {getItemLabel(p.items_eaten)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="z-10 mt-5 border-t border-white/10 pt-3 text-center text-xs font-semibold tracking-wide text-zinc-300">
            rodiziorace.mechama.eu
          </p>
        </div>
      </div>
    </>
  );
}
