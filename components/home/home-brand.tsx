"use client";

import { useLanguage } from "@/contexts/language-context";

export function HomeBrand({ compact = false }: { compact?: boolean }) {
  const { t } = useLanguage();
  const logoSize = compact ? "h-20 sm:h-24 md:h-36" : "h-32 sm:h-40 md:h-56";

  return (
    <div className="min-w-0 space-y-3 text-center md:text-left">
      <h1 id="home-title" tabIndex={-1} className="outline-none">
        <img
          src="/logo-big-light.png"
          alt="Rodízio Race"
          className={`mx-auto block w-auto max-w-full object-contain md:mx-0 dark:hidden ${logoSize}`}
        />
        <img
          src="/logo-big-dark.png"
          alt="Rodízio Race"
          className={`mx-auto hidden w-auto max-w-full object-contain md:mx-0 dark:block ${logoSize}`}
        />
      </h1>
      {!compact && (
        <p className="mx-auto max-w-xs text-balance text-sm leading-relaxed text-muted-foreground md:mx-0 md:text-base">
          {t.home.lobby_description}
        </p>
      )}
    </div>
  );
}
