export const statsRanges = [7, 30, 90] as const;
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

export type AdminStatistics = AdminTotals & {
  period: {
    days: StatsRange;
    from: string;
    to: string;
    accounts: number;
    previousAccounts: number;
    races: number;
    previousRaces: number;
    finishedRaces: number;
    participantEntries: number;
    accountsWithActivity: number;
    trafficSince: string | null;
    pageViews: number | null;
    daily: { day: string; accounts: number; races: number; pageViews: number | null }[];
    foods: { type: string; count: number }[];
    sections: { section: TrafficSection; views: number }[];
  };
};
