"use client";

import { useEffect, useState } from "react";
import { History } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";
import { getRecentRoom } from "@/lib/utils/recent-room";

export function RecentRoomAction({ loginCode }: { loginCode: string | null }) {
  const { t } = useLanguage();
  const [recent, setRecent] = useState<ReturnType<typeof getRecentRoom>>(null);

  useEffect(() => setRecent(getRecentRoom(loginCode)), [loginCode]);

  if (!recent) return null;
  return (
    <Button asChild variant="ghost" className="min-h-11 w-full justify-start gap-2 text-sm">
      <Link href={`/sala/${recent.code}${recent.spectator ? "?spectator=1" : ""}`}>
        <History aria-hidden="true" className="size-4 text-primary" />
        <span className="flex-1 text-left">{t.home.return_to_room}</span>
        <span className="font-mono text-xs font-bold tracking-wider text-muted-foreground">{recent.code}</span>
      </Link>
    </Button>
  );
}
