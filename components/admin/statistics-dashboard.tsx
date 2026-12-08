"use client";

import { useEffect, useState } from "react";
import {
  Activity, ArrowDown, ChevronDown, Eye, Flag, Gauge, RefreshCw, UsersRound,
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import {
  statsRanges, type AdminRaceFunnel, type AdminStatistics, type AdminTotals, type StatsRange,
} from "@/lib/admin/statistics";

const counts = new Intl.NumberFormat("en");
const dates = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const months = new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" });
const fullDates = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const timestamps = new Intl.DateTimeFormat("en", {
  dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
});
const tooltipStyle = {
  color: "var(--popover-foreground)",
  backgroundColor: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: "0.75rem",
};

const foodLabels: Record<string, string> = {
  pizza: "Pizza", sushi: "Sushi", burger: "Burgers", drinks: "Drinks",
};
const sectionLabels = {
  home: "Home", races: "Race rooms and QR pages", guides: "Guides and help", other: "Other public pages",
};

const formatDay = (day: string) => dates.format(new Date(day + "T00:00:00Z"));
const formatMonth = (day: string) => months.format(new Date(day + "T00:00:00Z"));
const formatCount = (value: number | null) => value === null ? "—" : counts.format(value);
const percentages = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });
const formatRate = (count: number, total: number) => total === 0 ? "—" : percentages.format(count / total);

function formatElapsed(seconds: number | null) {
  if (seconds === null) return "—";
  if (seconds < 1) return "<1 sec";

  const [unit, value] = seconds < 60 ? ["second", seconds] as const
    : seconds < 3600 ? ["minute", seconds / 60] as const
    : seconds < 86400 ? ["hour", seconds / 3600] as const
    : ["day", seconds / 86400] as const;
  return new Intl.NumberFormat("en", { style: "unit", unit, maximumFractionDigits: 1 }).format(value);
}

function changeLabel(value: number, previous: number | null) {
  if (previous === null) return "All time";
  const change = value - previous;
  if (change === 0) return "No change vs previous period";
  const signedCount = new Intl.NumberFormat("en", { signDisplay: "always" }).format(change);
  return `${signedCount} vs previous period`;
}

export function StatisticsDashboard({
  range,
  onRangeChange,
}: {
  range: StatsRange;
  onRangeChange: (range: StatsRange) => void;
}) {
  const [refresh, setRefresh] = useState(0);
  const [response, setResponse] = useState<{
    range: StatsRange;
    refresh: number;
    data?: AdminStatistics;
    error?: string;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const res = await fetch(`/api/admin/stats?days=${range}`, {
          signal: controller.signal, cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(res.status === 401
            ? "Your admin session has expired. Sign in again to view statistics."
            : "Statistics could not be loaded.");
        }
        const data: AdminStatistics = await res.json();
        if (!controller.signal.aborted) setResponse({ range, refresh, data });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResponse({ range, refresh, error: error instanceof Error ? error.message : "Statistics could not be loaded." });
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [range, refresh]);

  const result = response?.range === range && response.refresh === refresh ? response : null;
  const period = result?.data?.period;

  return (
    <section aria-labelledby="admin-statistics" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="admin-statistics" className="text-2xl font-bold tracking-tight sm:text-3xl">Overview</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {period ? `${fullDates.format(new Date(period.from + "T00:00:00Z"))} – ${fullDates.format(new Date(period.to + "T00:00:00Z"))} · UTC · Today is partial` : "Account growth, race activity, and site traffic"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border/70 bg-card p-1" role="group" aria-label="Statistics date range">
            {statsRanges.map((days) => (
              <Button key={days} type="button" aria-pressed={range === days} variant={range === days ? "secondary" : "ghost"}
                className="min-h-8 rounded-lg border-transparent px-3 text-xs" onClick={() => onRangeChange(days)}>
                <span>{days === "all" ? "All time" : `${days} days`}</span>
              </Button>
            ))}
          </div>
          <Button type="button" size="icon" variant="outline" aria-label="Refresh statistics" onClick={() => setRefresh((value) => value + 1)}>
            <RefreshCw className="size-4" aria-hidden="true" />
          </Button>
          {period && (
            <Button asChild size="sm" variant="outline" className="min-h-11 lg:hidden">
              <a href="#race-distribution">
                <ArrowDown className="size-4" aria-hidden="true" />
                Race distribution
              </a>
            </Button>
          )}
        </div>
      </div>

      {!result && <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground" role="status">Loading statistics…</p>}
      {result?.error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-card p-5" role="alert">
          <p className="text-sm">{result.error}</p>
          <Button type="button" variant="outline" onClick={() => setRefresh((value) => value + 1)}>Try again</Button>
        </div>
      )}
      {result?.data && (
        <div className="motion-panel space-y-5">
          <StatisticsContents stats={result.data} />
        </div>
      )}
    </section>
  );
}

function StatisticsContents({ stats }: { stats: AdminStatistics }) {
  const { period } = stats;
  const [trend, setTrend] = useState<"growth" | "traffic">("growth");
  const showsTraffic = trend === "traffic";
  const isMonthly = period.granularity === "month";
  const formatBucket = isMonthly ? formatMonth : formatDay;
  const intervalLabel = isMonthly ? "month" : "day";
  const activity = [
    { label: "Races finished", value: period.finishedRaces },
    { label: "Participant entries", value: period.participantEntries },
    { label: "Accounts that played", value: period.accountsWithActivity },
  ];
  const metrics = [
    { label: "New accounts", value: period.accounts, Icon: UsersRound, note: changeLabel(period.accounts, period.previousAccounts) },
    { label: "Races created", value: period.races, Icon: Flag, note: changeLabel(period.races, period.previousRaces) },
    { label: "Open races", value: stats.activeRacesCount, Icon: Activity, note: `${formatCount(stats.raceCount)} races all time` },
    { label: "Page views", value: period.pageViews, Icon: Eye, note: period.pageViews === null ? "Awaiting the first recorded view" : "Recorded views in this period" },
  ];

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Key statistics">
        {metrics.map(({ label, value, note, Icon }) => (
          <div key={label} className="min-w-0 rounded-2xl border border-border bg-card p-3.5 shadow-surface sm:p-5">
            <dt className="flex items-center justify-between gap-1.5 text-sm font-medium text-muted-foreground">
              {label}<Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
            </dt>
            <dd className="mt-2 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{formatCount(value)}</dd>
            <dd className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{note}</dd>
          </div>
        ))}
      </dl>

      <RaceInviteFunnel funnel={stats.raceFunnel} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-surface sm:p-6" aria-labelledby="growth-heading">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 id="growth-heading" className="text-lg font-bold tracking-tight">
                {showsTraffic ? "Page-view trend" : "Account and race growth"}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {showsTraffic ? `Recorded public page views per ${intervalLabel}` : `New accounts and races created per ${intervalLabel}`}
              </p>
            </div>
            <div className="flex gap-1" role="group" aria-label="Trend metric">
              <Button type="button" size="sm" variant={!showsTraffic ? "secondary" : "ghost"} aria-pressed={!showsTraffic} onClick={() => setTrend("growth")}><span>Growth</span></Button>
              <Button type="button" size="sm" variant={showsTraffic ? "secondary" : "ghost"} aria-pressed={showsTraffic} onClick={() => setTrend("traffic")}><span>Traffic</span></Button>
            </div>
          </div>
          {!showsTraffic && (
            <ul className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-muted-foreground" aria-label="Chart legend">
              <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-primary" />Accounts</li>
              <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-chart-2" />Races</li>
            </ul>
          )}
          {showsTraffic && period.pageViews === null ? (
            <p className="mt-4 grid h-48 place-items-center rounded-xl bg-muted/40 p-4 text-center text-sm text-muted-foreground">
              Page views will appear after the first recorded visit.
            </p>
          ) : (
            <div className="mt-4 h-56 min-w-0 sm:h-64" aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={period.daily} margin={{ left: 0, right: 2, top: 4, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.45} />
                  <XAxis dataKey="day" tickFormatter={formatBucket} minTickGap={28} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                  <YAxis allowDecimals={false} domain={[0, (max: number) => Math.max(1, max)]} width={30} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                  <Tooltip labelFormatter={(day) => formatBucket(String(day))} contentStyle={tooltipStyle} labelStyle={{ color: "var(--popover-foreground)" }} cursor={{ fill: "var(--muted)", opacity: 0.6 }} />
                  {showsTraffic && <Bar dataKey="pageViews" name="Page views" fill="var(--chart-2)" radius={[3, 3, 0, 0]} maxBarSize={24} isAnimationActive={false} />}
                  {!showsTraffic && <Bar dataKey="accounts" name="Accounts" fill="var(--primary)" radius={[3, 3, 0, 0]} maxBarSize={24} isAnimationActive={false} />}
                  {!showsTraffic && <Bar dataKey="races" name="Races" fill="var(--chart-2)" radius={[3, 3, 0, 0]} maxBarSize={24} isAnimationActive={false} />}
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <details className="group mt-3 border-t border-border/60 pt-3">
            <summary className="flex min-h-8 cursor-pointer list-none items-center gap-1.5 text-sm font-semibold">
              <ChevronDown className="size-4 group-open:rotate-180" aria-hidden="true" /> {isMonthly ? "View monthly data" : "View daily data"}
            </summary>
            <div className="mt-2 max-h-72 overflow-auto">
              <table className="w-full border-collapse text-left text-xs tabular-nums" aria-label={isMonthly ? "Monthly statistics" : "Daily statistics"}>
                <thead className="sticky top-0 bg-card text-muted-foreground">
                  <tr>{[isMonthly ? "Month (UTC)" : "Day (UTC)", "Accounts", "Races", "Page views"].map((label) => <th key={label} scope="col" className="border-b border-border/60 px-1 py-2">{label}</th>)}</tr>
                </thead>
                <tbody>
                  {period.daily.map((day) => (
                    <tr key={day.day} className="border-b border-border/30">
                      <th scope="row" className="whitespace-nowrap px-1 py-2 font-medium">{formatBucket(day.day)}</th>
                      <td className="px-1">{formatCount(day.accounts)}</td>
                      <td className="px-1">{formatCount(day.races)}</td>
                      <td className="px-1">{formatCount(day.pageViews)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>

        <section className="rounded-2xl border border-border bg-card p-4 shadow-surface sm:p-6" aria-labelledby="race-activity">
          <h3 id="race-activity" className="text-lg font-bold tracking-tight">Race activity</h3>
          <dl className="mt-3 divide-y divide-border/60">
            {activity.map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold tabular-nums">{formatCount(value)}</dd>
              </div>
            ))}
          </dl>
          <h4 className="mt-5 border-t border-border/60 pt-4 text-sm font-semibold">Races created by category</h4>
          {period.foods.length > 0 ? (
            <ul className="mt-3 space-y-3">
              {period.foods.map(({ type, count }) => (
                <li key={type}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span>{foodLabels[type] ?? "Other"}</span><span className="tabular-nums text-muted-foreground">{formatCount(count)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div className="h-full rounded-full bg-primary/75" style={{ width: `${100 * count / period.races}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-muted-foreground">No races created in this period.</p>}
        </section>
      </div>

      <RaceDistribution distribution={period.raceDistribution} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-4 shadow-surface sm:p-6" aria-labelledby="site-traffic">
          <h3 id="site-traffic" className="text-lg font-bold tracking-tight">Site traffic</h3>
          <p className="mt-1 text-sm text-muted-foreground">Public page views, including repeat visits.</p>
          {period.trafficSince ? (
            <>
              <p className="mt-3 text-xs text-muted-foreground">Recording began {formatDay(period.trafficSince)}, {period.trafficSince.slice(0, 4)} (UTC).</p>
              {period.sections.length ? (
                <dl className="mt-2 divide-y divide-border/60">
                  {period.sections.map(({ section, views }) => (
                    <div key={section} className="flex justify-between gap-3 py-2 text-sm">
                      <dt>{sectionLabels[section]}</dt>
                      <dd className="font-semibold tabular-nums">{formatCount(views)}</dd>
                    </div>
                  ))}
                </dl>
              ) : <p className="mt-3 text-sm text-muted-foreground">No page views in this period.</p>}
            </>
          ) : <p className="mt-3 text-sm text-muted-foreground">Page views will appear after the first recorded visit.</p>}
        </section>
        <section className="rounded-2xl border border-border bg-card p-4 shadow-surface sm:p-6" aria-labelledby="lifetime-totals">
          <h3 id="lifetime-totals" className="text-lg font-bold tracking-tight">All-time totals</h3>
          <TotalsGrid stats={stats} />
          <p className="mt-4 text-xs text-muted-foreground">
            Last recorded activity {stats.lastActivityAt ? `${timestamps.format(new Date(stats.lastActivityAt))} UTC` : "—"}
          </p>
        </section>
      </div>
    </>
  );
}

function RaceInviteFunnel({ funnel }: { funnel: AdminRaceFunnel | null }) {
  const total = funnel?.roomsCreated ?? 0;
  const steps = funnel && [
    { label: "Room created", count: total },
    { label: "Shared invite opened", count: funnel.roomsWithInviteOpened },
    { label: "Second player joined after invite", count: funnel.roomsWithSecondPlayerAfterInvite },
  ];

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-surface sm:p-6" aria-labelledby="race-invite-funnel">
      <h3 id="race-invite-funnel" className="text-lg font-bold tracking-tight">Race invite funnel</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Each step counts rooms created in the selected date range. Invite opens include shared links and QR scans.
      </p>
      {!funnel ? (
        <p className="mt-4 text-sm text-muted-foreground">Funnel data is temporarily unavailable.</p>
      ) : total === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No rooms were tracked in this range. Tracking starts with newly created rooms.</p>
      ) : (
        <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <dl className="space-y-3">
            {steps?.map(({ label, count }) => (
              <div key={label} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1.5">
                <dt className="text-sm font-medium">{label}</dt>
                <dd className="text-right text-sm tabular-nums">
                  <span className="font-semibold">{formatCount(count)}</span>{" "}
                  <span className="text-muted-foreground">({formatRate(count, total)})</span>
                </dd>
                <div aria-hidden="true" className="col-span-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${100 * count / total}%` }} />
                </div>
              </div>
            ))}
          </dl>
          <dl className="space-y-4 rounded-xl bg-muted/50 p-4">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Rooms that reached two players</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums">{formatRate(funnel.roomsWithSecondPlayer, total)}</dd>
              <dd className="text-xs text-muted-foreground">{formatCount(funnel.roomsWithSecondPlayer)} of {formatCount(total)} rooms, including code joins</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Median time to second player</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums">{formatElapsed(funnel.medianSecondsToSecondPlayer)}</dd>
            </div>
          </dl>
        </div>
      )}
      {funnel?.trackedSince && (
        <p className="mt-4 text-xs text-muted-foreground">
          Tracking began {fullDates.format(new Date(funnel.trackedSince))} (UTC).
        </p>
      )}
    </section>
  );
}

function RaceDistribution({ distribution }: { distribution: AdminStatistics["period"]["raceDistribution"] }) {
  return (
    <section className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-surface sm:p-6" aria-labelledby="race-distribution">
      <h3 id="race-distribution" tabIndex={-1} className="scroll-mt-4 text-lg font-bold tracking-tight">Race distribution</h3>
      <p className="mt-1 text-sm text-muted-foreground">How many races had each player count, including guests.</p>
      {distribution.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No races created in this period.</p>
      ) : (
        <>
          <div className="mt-4 max-h-96 overflow-y-auto" aria-hidden="true">
            <div style={{ height: Math.max(130, distribution.length * 28 + 56) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={distribution} margin={{ left: 3, right: 12, top: 4, bottom: 20 }}>
                  <CartesianGrid horizontal={false} stroke="var(--border)" strokeOpacity={0.45} />
                  <XAxis
                    type="number" allowDecimals={false} axisLine={false} tickLine={false}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    label={{ value: "Number of races", position: "insideBottom", offset: -12, fill: "var(--muted-foreground)", fontSize: 12 }}
                  />
                  <YAxis
                    type="category" dataKey="players" interval={0} width={66} axisLine={false} tickLine={false}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    label={{ value: "Players per race", angle: -90, position: "insideLeft", fill: "var(--muted-foreground)", fontSize: 12 }}
                  />
                  <Tooltip
                    labelFormatter={(players) => `${formatCount(Number(players))} players per race`}
                    contentStyle={tooltipStyle} labelStyle={{ color: "var(--popover-foreground)" }}
                    cursor={{ fill: "var(--muted)", opacity: 0.6 }}
                  />
                  <Bar dataKey="races" name="Races" fill="var(--primary)" radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <details className="group mt-3 border-t border-border/60 pt-3">
            <summary className="flex min-h-8 cursor-pointer list-none items-center gap-1.5 text-sm font-semibold">
              <ChevronDown className="size-4 group-open:rotate-180" aria-hidden="true" /> View distribution data
            </summary>
            <table className="mt-2 w-full border-collapse text-left text-sm tabular-nums" aria-label="Race distribution data">
              <thead className="border-b border-border/60 text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="py-2">Players per race</th>
                  <th scope="col" className="py-2 text-right">Number of races</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {distribution.map(({ players, races }) => (
                  <tr key={players}>
                    <th scope="row" className="py-2 font-medium">{formatCount(players)}</th>
                    <td className="py-2 text-right">{formatCount(races)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}

function TotalsGrid({ stats, user = false }: { stats: AdminTotals; user?: boolean }) {
  const totals = user
    ? [["Races played", stats.raceCount], ["Open races", stats.activeRacesCount], ["Items counted", stats.totalItemsCount], ["Photos recorded", stats.photoCount]] as const
    : [["Accounts", stats.accountCount], ["Races", stats.raceCount], ["Guest entries", stats.playersWithoutAccountCount], ["Items counted", stats.totalItemsCount], ["Photos recorded", stats.photoCount]] as const;

  return (
    <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
      {totals.map(([label, total]) => (
        <div key={label}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="mt-0.5 text-lg font-bold tabular-nums">{formatCount(total)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function UserStatistics({ username }: { username: string }) {
  const [data, setData] = useState<AdminTotals | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ username });
    void fetch(`/api/admin/stats?${params}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load user statistics");
        const totals: AdminTotals = await res.json();
        if (!controller.signal.aborted) setData(totals);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [username]);

  return (
    <section className="rounded-xl border border-border/65 bg-background/60 p-4" aria-label="User activity">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Gauge className="size-4 text-primary" aria-hidden="true" /> User activity</h3>
      {data && <TotalsGrid stats={data} user />}
      {!data && <p className="mt-2 text-sm text-muted-foreground" role={failed ? "alert" : "status"}>{failed ? "Could not load user statistics." : "Loading user statistics…"}</p>}
    </section>
  );
}
