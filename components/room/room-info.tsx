"use client";

import { Check, Copy, Monitor, QrCode, Users, Utensils } from "lucide-react";
import Link from "next/link";
import { raceExtras } from "@/lib/i18n/race-extras";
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
  tvHref?: string;
}

export function RoomInfo({
  race,
  participantsCount,
  totalItems,
  roomCode,
  copied,
  onCopyCode,
  onOpenQrCode,
  tvHref,
}: RoomInfoProps) {
  const { t, language } = useLanguage();
  const foodTypeLabel = getFoodTypeLabel(race.food_type, language);

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-surface sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent sm:size-14">
            <FoodIcon
              type={race.food_type}
              className="size-6 text-primary sm:size-7"
            />
          </div>
          <div className="space-y-0 sm:space-y-0.5">
            <p className="text-xs font-medium text-muted-foreground">
              {t.room.competition_of}
            </p>
            <h1 className="break-words text-2xl font-bold capitalize leading-tight tracking-tight sm:text-3xl">
              {foodTypeLabel}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-2.5 py-1.5">
          <div className="text-left leading-none">
            <p className="text-[11px] font-medium text-muted-foreground">
              {t.common.room}
            </p>
            <p className="mt-1 font-mono text-base font-semibold leading-none">
              {roomCode}
            </p>
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={onCopyCode}
            className="size-10 rounded-lg bg-card"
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
              className="size-10 rounded-lg bg-card"
              aria-label={t.room.show_invite_qr}
              title={t.room.show_invite_qr}
            >
              <QrCode className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-3 text-xs font-medium text-muted-foreground sm:text-sm">
        <span className="flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" /> {participantsCount}{" "}
          {t.common.players}
        </span>

        <span className="size-1 rounded-full bg-input" />

        <span className="flex items-center gap-1.5 text-foreground/80">
          <Utensils className="h-3.5 w-3.5" /> {totalItems} total
        </span>

        <span className="size-1 rounded-full bg-input" />

        <span className="flex items-center gap-1.5 text-primary">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          {t.common.live}
        </span>
        {tvHref && (
          <Button asChild size="sm" variant="outline" className="ml-auto min-h-9">
            <Link href={tvHref}><Monitor aria-hidden="true" /> {raceExtras[language].tv}</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
