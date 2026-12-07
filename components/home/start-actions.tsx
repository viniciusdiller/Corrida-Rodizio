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
      <Button
        size="lg"
        className="min-h-14 w-full text-base font-bold shadow-lg shadow-primary/15 sm:text-lg"
        onClick={() => onSetFlow("create")}
      >
        {t.home.create_race}
        <Rocket className="ml-2 h-5 w-5" />
      </Button>
      <Button
        variant="outline"
        className="min-h-12 w-full border-border/70 text-sm font-semibold"
        onClick={() => onSetFlow("join")}
      >
        {t.home.join_race}
        <Swords className="ml-2 h-5 w-5" />
      </Button>
    </div>
  );
}
