export const statsRanges = [7, 30, 90, "all"] as const;
export type StatsRange = (typeof statsRanges)[number];

export type AdminTotals = {
  raceCount: number;
  activeRacesCount: number;
  playersWithoutAccountCount: number;
  accountCount: number;
  totalItemsCount: number;
  photoCount: number;
  lastActivityAt: string | null;
};

export const trafficSections = ["home", "races", "guides", "other"] as const;
export type TrafficSection = (typeof trafficSections)[number];

export type AdminRaceFunnel = {
  trackedSince: string | null;
  roomsCreated: number;
  roomsWithInviteOpened: number;
  roomsWithSecondPlayer: number;
  roomsWithSecondPlayerAfterInvite: number;
  medianSecondsToSecondPlayer: number | null;
};

export type AdminStatistics = AdminTotals & {
  raceFunnel: AdminRaceFunnel | null;
  period: {
    days: Exclude<StatsRange, "all"> | null;
    granularity: "day" | "month";
    from: string;
    to: string;
    accounts: number;
    previousAccounts: number | null;
    races: number;
    previousRaces: number | null;
    finishedRaces: number;
    participantEntries: number;
    accountsWithActivity: number;
    trafficSince: string | null;
    pageViews: number | null;
    daily: { day: string; accounts: number; races: number; pageViews: number | null }[];
    foods: { type: string; count: number }[];
    raceDistribution: { players: number; races: number }[];
    sections: { section: TrafficSection; views: number }[];
  };
};
