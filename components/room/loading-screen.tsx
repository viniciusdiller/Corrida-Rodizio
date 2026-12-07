"use client";

import { Loader2 } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

export function LoadingScreen() {
  const { t } = useLanguage();

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-b from-muted/55 to-background p-4">
      <div role="status" className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
        <Loader2 className="size-5 text-primary motion-safe:animate-spin" aria-hidden="true" />
        {t.room.loading_arena}
      </div>
    </main>
  );
}
