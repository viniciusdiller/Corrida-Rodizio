import { Button } from "@/components/ui/button";
import { Rocket, Swords } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

interface StartActionsProps {
  onSetFlow: (flow: "create" | "join") => void;
}

export function StartActions({ onSetFlow }: StartActionsProps) {
  const { t } = useLanguage();

  return (
    <div
      data-tour="home-start-actions"
      className="grid gap-3 motion-safe:animate-in motion-safe:fade-in"
    >
      <div className="space-y-1.5">
        <Button
          size="lg"
          className="min-h-14 w-full text-base font-bold shadow-lg shadow-primary/15 sm:text-lg"
          aria-describedby="create-room-note"
          onClick={() => onSetFlow("create")}
        >
          {t.home.create_race}
          <Rocket aria-hidden="true" className="ml-2 h-5 w-5" />
        </Button>
        <p id="create-room-note" className="px-1 text-center text-xs text-muted-foreground">{t.home.create_room_note}</p>
      </div>
      <div className="space-y-1.5">
        <Button
          variant="outline"
          className="min-h-12 w-full border-border/70 text-sm font-semibold"
          aria-describedby="join-room-note"
          onClick={() => onSetFlow("join")}
        >
          {t.home.join_race}
          <Swords aria-hidden="true" className="ml-2 h-5 w-5" />
        </Button>
        <p id="join-room-note" className="px-1 text-center text-xs text-muted-foreground">{t.home.join_room_note}</p>
      </div>
    </div>
  );
}
