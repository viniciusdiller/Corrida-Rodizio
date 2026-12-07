"use client";

import { Check, Copy, QrCode, Users, Utensils } from "lucide-react";
import { FoodIcon } from "@/components/food-icon";
import { Button } from "@/components/ui/button";
import { Race } from "@/types/database";
import { useLanguage } from "@/contexts/language-context";
import { getFoodTypeLabel } from "@/lib/utils/food-type";

interface RoomInfoProps {
  race: Race;
  participantsCount: number;
  totalItems: number;
  roomCode: string;
  copied: boolean;
  onCopyCode: () => void;
  onOpenQrCode?: () => void;
}

export function RoomInfo({
  race,
  participantsCount,
  totalItems,
  roomCode,
  copied,
  onCopyCode,
  onOpenQrCode,
}: RoomInfoProps) {
  const { t, language } = useLanguage();
  const foodTypeLabel = getFoodTypeLabel(race.food_type, language);
  const qrLabel =
    language === "en"
      ? "Open room QR code"
      : language === "es"
        ? "Abrir QR de la sala"
        : language === "fr"
          ? "Ouvrir le QR de la salle"
          : "Abrir QR da sala";

  return (
    <div className="space-y-2 py-2 sm:space-y-3 sm:py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex items-center gap-3">
          <div className="inline-flex shrink-0 items-center justify-center w-14 h-14 rounded-2xl bg-card shadow-xl border border-muted sm:w-20 sm:h-20 sm:rounded-3xl">
            <FoodIcon
              type={race.food_type}
              className="h-7 w-7 text-primary sm:h-10 sm:w-10"
            />
          </div>
          <div className="space-y-0 sm:space-y-0.5">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-primary sm:text-xs sm:tracking-[0.3em]">
              {t.room.competition_of}
            </p>
            <h1 className="text-3xl font-black capitalize sm:text-4xl">
              {foodTypeLabel}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-muted/60 bg-background/60 px-3 py-2 shadow-sm">
          <div className="text-right leading-none">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              {t.common.room}
            </p>
            <p className="font-mono font-bold text-lg leading-none">
              {roomCode}
            </p>
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={onCopyCode}
            className="size-11 rounded-xl border border-muted/50 bg-background/80 hover:cursor-pointer"
            aria-label={copied ? t.common.copied : t.room.copy_link}
          >
            {copied ? (
              <Check className="h-4 w-4 text-green-500" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>
          {onOpenQrCode ? (
            <Button
              size="icon"
              variant="ghost"
              onClick={onOpenQrCode}
              className="size-11 rounded-xl border border-muted/50 bg-background/80 hover:cursor-pointer"
              aria-label={qrLabel}
              title={qrLabel}
            >
              <QrCode className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground sm:gap-3 sm:text-xs">
        <span className="flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" /> {participantsCount}{" "}
          {t.common.players}
        </span>

        <span className="w-1 h-1 bg-muted rounded-full" />

        {/* Novo contador total */}
        <span className="flex items-center gap-1.5 text-foreground/80">
          <Utensils className="h-3.5 w-3.5" /> {totalItems} total
        </span>

        <span className="w-1 h-1 bg-muted rounded-full" />

        <span className="text-primary motion-safe:animate-pulse">● {t.common.live}</span>
      </div>
    </div>
  );
}
