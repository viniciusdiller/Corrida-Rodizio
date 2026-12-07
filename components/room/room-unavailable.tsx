"use client";

import Link from "next/link";
import { ArrowLeft, Flag, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/contexts/language-context";

export function RoomUnavailable({
  roomCode,
  missing,
  onRetry,
}: {
  roomCode: string;
  missing: boolean;
  onRetry: () => void;
}) {
  const { t } = useLanguage();
  const Icon = missing ? Flag : WifiOff;

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-b from-muted/55 to-background p-4">
      <Card className="w-full max-w-sm rounded-2xl bg-card text-center shadow-lg">
        <CardContent className="space-y-4">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
            <Icon className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <p className="break-all font-mono text-xs font-semibold tracking-wider text-muted-foreground">{roomCode}</p>
            <h1 className="text-xl font-bold tracking-tight">{missing ? t.room.room_missing_title : t.room.room_load_title}</h1>
            <p className="text-sm text-muted-foreground">{missing ? t.room.room_missing_note : t.room.room_load_note}</p>
          </div>
          <div className="grid gap-2">
            {!missing && (
              <Button type="button" className="min-h-11" onClick={onRetry}>
                <RefreshCw className="size-4" aria-hidden="true" />{t.room.retry}
              </Button>
            )}
            <Button asChild variant="outline" className="min-h-11">
              <Link href="/"><ArrowLeft className="size-4" aria-hidden="true" />{t.common.back}</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
