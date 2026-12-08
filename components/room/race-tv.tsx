"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, ChevronLeft, ChevronRight, Copy, Maximize, Minimize, Pause, Play, Trophy } from "lucide-react";
import { FoodIcon } from "@/components/food-icon";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";
import type { RaceMotion } from "@/lib/hooks/use-race-motion";
import { raceExtras } from "@/lib/i18n/race-extras";
import { getFoodTypeLabel, getFoodTypeUnit } from "@/lib/utils/food-type";
import { buildRoomInvitePath, buildRoomInviteUrl } from "@/lib/utils/room-invite";
import { compareParticipantRank } from "@/lib/utils/participant-rank";
import type { Participant, Race } from "@/types/database";
import { RaceLeadNotice } from "./race-lead-notice";
import { RaceStandings } from "./race-standings";
import { RaceTrack } from "./race-track";
import { createRoomInviteQr } from "./room-qr-page";

const PINNED_RUNNERS = 3;
const RUNNERS_PER_GROUP = 6;
const ROTATION_INTERVAL_MS = 10000;

export function RaceTv({ race, participants, motion, returnAsSpectator }: {
  race: Race;
  participants: Participant[];
  motion: RaceMotion;
  returnAsSpectator: boolean;
}) {
  const { t, language } = useLanguage();
  const copy = raceExtras[language];
  const screen = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const [group, setGroup] = useState(0);
  const [rotationPaused, setRotationPaused] = useState<boolean | null>(null);
  const paused = rotationPaused ?? motion.reducedMotion;
  const groupCount = Math.max(1, Math.ceil((participants.length - PINNED_RUNNERS) / RUNNERS_PER_GROUP));
  const paged = race.is_active && groupCount > 1;
  const activeGroup = group % groupCount;

  const visibleRunnerIds = useMemo(() => {
    if (!paged) return undefined;
    const leaders = [...participants].sort(compareParticipantRank).slice(0, PINNED_RUNNERS);
    const leaderIds = new Set(leaders.map((runner) => runner.id));
    const remaining = participants
      .filter((runner) => !leaderIds.has(runner.id))
      .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
    const start = activeGroup * RUNNERS_PER_GROUP;
    return [
      ...leaderIds,
      ...remaining.slice(start, start + RUNNERS_PER_GROUP).map((runner) => runner.id),
    ];
  }, [activeGroup, paged, participants]);

  useEffect(() => {
    if (!paged || paused) return;
    const timer = window.setTimeout(
      () => setGroup((current) => (current + 1) % groupCount),
      ROTATION_INTERVAL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [activeGroup, groupCount, paged, paused]);

  const [invite, setInvite] = useState<{ url: string; qr: string | null } | null>(null);
  const roomPath = buildRoomInvitePath(race.room_code, language);
  const roomHref = returnAsSpectator ? `${roomPath}&spectator=1` : roomPath;
  const total = participants.reduce((sum, participant) => sum + participant.items_eaten, 0);
  const itemLabel = (count: number) => getFoodTypeUnit(race.food_type, language, count) || "";

  useEffect(() => {
    const url = buildRoomInviteUrl(window.location.origin, race.room_code, language);
    setInvite({ url, qr: null });
    let mounted = true;
    void createRoomInviteQr(url, 400).then((qr) => {
      if (mounted) setInvite({ url, qr });
    }).catch(() => {
      // The room code and invite link also work without the image.
    });
    return () => { mounted = false; };
  }, [race.room_code, language]);

  useEffect(() => {
    setCanFullscreen(document.fullscreenEnabled && typeof screen.current?.requestFullscreen === "function");
    const onFullscreenChange = () => setFullscreen(document.fullscreenElement === screen.current);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!race.is_active || !navigator.wakeLock) return;
    let active = true;
    let lock: WakeLockSentinel | null = null;
    let requesting = false;
    async function keepScreenOn() {
      if (document.visibilityState !== "visible" || requesting || (lock && !lock.released)) return;
      requesting = true;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (!active) await lock.release();
      } catch {
        // The display still works when the platform does not grant a wake lock.
      } finally {
        requesting = false;
      }
    }
    void keepScreenOn();
    document.addEventListener("visibilitychange", keepScreenOn);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", keepScreenOn);
      void lock?.release().catch(() => {});
    };
  }, [race.is_active]);

  async function copyTvLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t.common.copied);
    } catch {
      toast.error(t.room.copy_link_error);
    }
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await screen.current?.requestFullscreen();
    } catch {
      setCanFullscreen(false);
    }
  }

  return (
    <main ref={screen} className="min-h-dvh bg-background [&:fullscreen]:h-dvh [&:fullscreen]:overflow-y-auto px-4 py-4 text-foreground sm:px-7 lg:px-10 lg:py-7">
      <div className="mx-auto max-w-[105rem] space-y-4 sm:space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 sm:pb-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary sm:size-16">
              <FoodIcon type={race.food_type} className="size-6 sm:size-8" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-primary">
                {race.is_active ? copy.live : copy.finished}
              </p>
              <h1 className="break-words text-2xl font-black capitalize tracking-tight sm:text-4xl xl:text-5xl">
                {getFoodTypeLabel(race.food_type, language)}
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canFullscreen && (
              <Button variant="outline" type="button" onClick={toggleFullscreen}>
                {fullscreen ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
                {fullscreen ? copy.exitFullscreen : copy.fullscreen}
              </Button>
            )}
            {race.is_active && (
              <Button variant="ghost" type="button" onClick={copyTvLink}>
                <Copy aria-hidden="true" /> {copy.copyTv}
              </Button>
            )}
            <Button asChild variant="ghost">
              <Link href={roomHref}>
                <ArrowLeft aria-hidden="true" />
                {race.is_active ? copy.back : copy.results}
              </Link>
            </Button>
          </div>
        </header>

        <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,21%)] lg:gap-6">
          <section aria-label={race.is_active ? copy.live : copy.finished} className="order-2 min-w-0 space-y-4 lg:order-1 lg:space-y-6">
            {paged && (
              <div role="group" aria-label={copy.runnerGroups} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2">
                <p className="text-sm font-bold tabular-nums" aria-live={paused ? "polite" : "off"}>
                  {copy.group.replace("{page}", String(activeGroup + 1)).replace("{total}", String(groupCount))}
                </p>
                <div className="flex flex-wrap gap-1">
                  <Button size="icon" variant="ghost" type="button" aria-label={copy.previousGroup}
                    title={copy.previousGroup} onClick={() => setGroup((current) => (current + groupCount - 1) % groupCount)}>
                    <ChevronLeft aria-hidden="true" />
                  </Button>
                  <Button size="sm" variant="outline" type="button" onClick={() => setRotationPaused(!paused)}>
                    {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
                    {paused ? copy.resumeRotation : copy.pauseRotation}
                  </Button>
                  <Button size="icon" variant="ghost" type="button" aria-label={copy.nextGroup}
                    title={copy.nextGroup} onClick={() => setGroup((current) => (current + 1) % groupCount)}>
                    <ChevronRight aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}
            {race.is_active ? participants.length ? (
              <RaceTrack
                participants={participants}
                isTeamMode={race.is_team_mode}
                motion={motion}
                presentation
                visibleRunnerIds={visibleRunnerIds}
              />
            ) : (
              <div className="grid min-h-52 place-items-center rounded-2xl border border-dashed border-border font-semibold text-muted-foreground">
                <p>{copy.waiting}</p>
              </div>
            ) : (
              <div className="flex items-center gap-4 rounded-2xl border border-primary/30 bg-card p-5 text-xl font-bold sm:p-8 sm:text-3xl">
                <Trophy aria-hidden="true" className="size-8 text-primary" /> {copy.finished}
              </div>
            )}
            <RaceStandings participants={participants} currentParticipantId={null} getItemLabel={itemLabel} />
          </section>
          <aside className={`order-1 grid grid-cols-2 items-center gap-x-3 rounded-2xl border border-border bg-card p-3 text-center shadow-surface lg:sticky lg:top-6 lg:order-2 lg:block lg:p-4 xl:p-5 ${paged ? "sticky top-2 z-20" : ""}`}>
            <div>
              <p className="text-sm font-semibold text-muted-foreground">{t.common.room}</p>
              <p className="font-mono text-3xl font-black tracking-[0.12em] sm:text-4xl">{race.room_code}</p>
            </div>
            {race.is_active && invite && (
              <Link href={invite.url} className="mx-auto block w-full max-w-[6.5rem] rounded-xl text-xs font-bold lg:mt-3 lg:max-w-none lg:text-sm">
                {invite.qr && <img src={invite.qr} alt="" className="mb-2 aspect-square w-full rounded-xl bg-white" />}
                {copy.scan}
              </Link>
            )}
            <div className="col-span-2 mt-3 grid grid-cols-2 gap-3 border-t border-border pt-2 lg:mt-4 lg:pt-3">
              <div><p className="text-xl font-black tabular-nums">{participants.length}</p><p className="text-xs text-muted-foreground">{t.common.players}</p></div>
              <div><p className="text-xl font-black tabular-nums">{total}</p><p className="text-xs text-muted-foreground">{itemLabel(total)}</p></div>
            </div>
          </aside>
        </div>
      </div>
      <RaceLeadNotice notice={motion.leadChange} animate={motion.enabled} />
    </main>
  );
}
