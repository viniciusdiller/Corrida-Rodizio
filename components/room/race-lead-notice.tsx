"use client";

import { Trophy } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import type { RaceMotion } from "@/lib/hooks/use-race-motion";
import { getAvatarUrl, isImageAvatar } from "@/lib/utils/avatars";

export function RaceLeadNotice({ notice, animate }: { notice: RaceMotion["leadChange"]; animate: boolean }) {
  const { t } = useLanguage();
  const text = notice ? t.room.race_new_leader.replace("{name}", notice.player.name) : "";

  return (
    <>
      <div role="status" className="sr-only">{text}</div>
      {notice && animate && (
        <div
          key={notice.scoredAt}
          aria-hidden="true"
          className="race-lead-notice pointer-events-none fixed left-1/2 top-[42%] z-30 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 flex-col items-center gap-2 rounded-2xl border border-primary/30 bg-card px-6 py-4 text-center shadow-xl sm:px-8"
        >
          {notice.player.avatar && isImageAvatar(notice.player.avatar)
            ? <img src={getAvatarUrl(notice.player.avatar)} alt="" className="h-16 max-w-24 object-contain sm:h-20" />
            : <Trophy className="size-10 text-primary" />}
          <div className="min-w-0 max-w-full break-words text-xl font-bold tracking-tight text-primary sm:text-2xl">{text}</div>
        </div>
      )}
    </>
  );
}
