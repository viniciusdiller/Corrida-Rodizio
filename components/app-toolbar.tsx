"use client";

import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageToggle } from "@/components/language-toggle";
import { NotificationCenter } from "@/components/notifications/notification-center";

export function AppToolbar({
  accountPill,
  onOpenAccountMenu,
}: {
  accountPill?: ReactNode;
  onOpenAccountMenu?: () => void;
}) {
  return (
    <header className="flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
      <div className="min-w-0">{accountPill}</div>
      <div className="flex items-center gap-2">
        <LanguageToggle />
        <ThemeToggle />
        <NotificationCenter onOpenAccountMenu={onOpenAccountMenu} />
      </div>
    </header>
  );
}
