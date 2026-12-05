import { localDateString } from "@mediarium/config";
import {
  getMostWatchedSeries,
  getProfileTotals,
  getWatchDays,
} from "@mediarium/db/queries/profile";

/** Hours watched needed to reach each level (level 1 starts at 0). */
export const LEVEL_HOURS = [0, 10, 50, 150, 400, 800, 1500, 3000] as const;

export interface ProfileLevel {
  /** 1-based level number. */
  level: number;
  /** Hours where this level starts. */
  fromHours: number;
  /** Hours where the next level starts; null at the top level. */
  nextHours: number | null;
}

export function levelForHours(hours: number): ProfileLevel {
  let index = 0;
  for (let i = 0; i < LEVEL_HOURS.length; i++) {
    if (hours >= LEVEL_HOURS[i]) index = i;
  }
  return {
    level: index + 1,
    fromHours: LEVEL_HOURS[index],
    nextHours: index + 1 < LEVEL_HOURS.length ? LEVEL_HOURS[index + 1] : null,
  };
}

function previousDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return localDateString(new Date(y, m - 1, d - 1));
}

/**
 * Streaks of consecutive days with something watched. The current streak counts back from
 * today, or from yesterday when nothing has been watched yet today (it isn't broken until the
 * day ends). `days` is the list of watch days, newest first.
 */
export function computeStreaks(days: string[], today = localDateString()) {
  const set = new Set(days);
  let current = 0;
  let cursor = set.has(today) ? today : previousDay(today);
  while (set.has(cursor)) {
    current++;
    cursor = previousDay(cursor);
  }

  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of [...set].sort()) {
    run = prev && previousDay(day) === prev ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = day;
  }
  return { current, longest };
}

export interface ProfileOverview {
  moviesWatched: number;
  episodesWatched: number;
  seriesWatched: number;
  minutesWatched: number;
  currentStreakDays: number;
  longestStreakDays: number;
  level: ProfileLevel;
  cover: {
    titleId: string;
    title: string;
    backdropPath: string | null;
    backdropThumbHash: string | null;
  } | null;
}

/** Everything the profile page shows about the user's watching, from local data only. */
export function getProfileOverview(userId: string): ProfileOverview {
  const totals = getProfileTotals(userId);
  const minutesWatched = totals.movieMinutes + totals.episodeMinutes;
  const streaks = computeStreaks(getWatchDays(userId));
  const top = getMostWatchedSeries(userId);
  return {
    moviesWatched: totals.moviesWatched,
    episodesWatched: totals.episodesWatched,
    seriesWatched: totals.seriesWatched,
    minutesWatched,
    currentStreakDays: streaks.current,
    longestStreakDays: streaks.longest,
    level: levelForHours(minutesWatched / 60),
    cover: top
      ? {
          titleId: top.id,
          title: top.title,
          backdropPath: top.backdropPath,
          backdropThumbHash: top.backdropThumbHash,
        }
      : null,
  };
}
