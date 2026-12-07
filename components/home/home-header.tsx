import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageToggle } from "@/components/language-toggle";
import { NotificationCenter } from "@/components/notifications/notification-center";

interface HomeHeaderProps {
  isCompact?: boolean;
  accountPill?: ReactNode;
  onOpenAccountMenu?: () => void;
}

export function HomeHeader({
  isCompact,
  accountPill,
  onOpenAccountMenu,
}: HomeHeaderProps) {
  const logoSize = isCompact ? "h-24 sm:h-28 md:h-32" : "h-40 sm:h-44 md:h-56";

  return (
    <div className="text-center transition-all duration-300">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 pt-2 sm:pt-4 md:pt-6">
        <div className="min-w-0">{accountPill}</div>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
          <NotificationCenter onOpenAccountMenu={onOpenAccountMenu} />
        </div>
      </div>
      <div className="mt-2 sm:mt-3">
        <div className="flex flex-col items-center">
          <h1 id="home-title" tabIndex={-1} className="outline-none">
            <img
              src="/logo-big-light.png"
              alt="Rodízio Race"
              className={`block dark:hidden w-auto max-w-full object-contain ${logoSize}`}
            />
            <img
              src="/logo-big-dark.png"
              alt="Rodízio Race"
              className={`hidden dark:block w-auto max-w-full object-contain ${logoSize}`}
            />
          </h1>
          {!isCompact && (
            <p lang="pt-BR" className="mt-1 text-balance text-xs font-semibold tracking-wider text-muted-foreground uppercase sm:text-sm">
              A elite da comilança competitiva
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
