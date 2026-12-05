import { localDateString } from "@mediarium/config";
import { getTitlesByIds } from "@mediarium/db/queries/discovery";
import {
  getGenreNamesByTitleIds,
  getRatingsByTitleIds,
  getWatchesBetween,
  getWatchYears,
} from "@mediarium/db/queries/year-review";

import { computeStreaks } from "./profile";

/** TMDB genre for anime and cartoons; it says little about taste, so it's left out of the top. */
const ANIMATION_GENRE_ID = 16;

export interface YearReviewTitle {
  titleId: string;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
}

export interface YearReview {
  year: number;
  /** Years with something watched, newest first (always includes `year`). */
  years: number[];
  minutesWatched: number;
  moviesWatched: number;
  episodesWatched: number;
  seriesWatched: number;
  /** Days of the year with at least one watch. */
  daysWatched: number;
  longestStreakDays: number;
  /** Minutes per month, January first (12 values). */
  monthMinutes: number[];
  /** 1–12, the month with the most minutes; null when nothing was watched. */
  busiestMonth: number | null;
  /** 0 = Sunday … 6 = Saturday, the weekday with the most watches. */
  favoriteWeekday: number | null;
  /** Series with the most episodes watched this year (up to 5). */
  topSeries: (YearReviewTitle & { episodes: number; minutes: number })[];
  /** Movies watched this year, best rated first, then most rewatched (up to 10). */
  topMovies: (YearReviewTitle & { rating: number | null; watches: number })[];
  /** Genres by number of watches (up to 5), animation aside. */
  topGenres: { name: string; watches: number }[];
  /** The first thing watched this year. */
  firstWatch: (YearReviewTitle & { date: string }) | null;
}

/**
 * "Your year in Mediarium": everything watched in a calendar year (local time), worked out from
 * local data only (no TMDB calls).
 */
export function getYearReview(userId: string, year: number): YearReview {
  const from = new Date(year, 0, 1);
  const to = new Date(year + 1, 0, 1);
  const { movies, episodes } = getWatchesBetween(userId, from, to);
  const all = [
    ...movies.map((w) => ({ ...w, kind: "movie" as const })),
    ...episodes.map((w) => ({ ...w, kind: "episode" as const })),
  ];

  const monthMinutes = Array.from({ length: 12 }, () => 0);
  const weekdayCounts = Array.from({ length: 7 }, () => 0);
  const days = new Set<string>();
  const titleWatches = new Map<string, number>();
  for (const w of all) {
    monthMinutes[w.watchedAt.getMonth()] += w.minutes;
    weekdayCounts[w.watchedAt.getDay()]++;
    days.add(localDateString(w.watchedAt));
    titleWatches.set(w.titleId, (titleWatches.get(w.titleId) ?? 0) + 1);
  }
  const minutesWatched = monthMinutes.reduce((a, b) => a + b, 0);

  // Series: episodes and minutes per show
  const series = new Map<string, { episodes: number; minutes: number }>();
  for (const w of episodes) {
    const entry = series.get(w.titleId) ?? { episodes: 0, minutes: 0 };
    entry.episodes++;
    entry.minutes += w.minutes;
    series.set(w.titleId, entry);
  }
  const topSeriesIds = [...series.entries()]
    .sort((a, b) => b[1].episodes - a[1].episodes || b[1].minutes - a[1].minutes)
    .slice(0, 5);

  // Movies: watches per movie, then the user's stars
  const movieWatches = new Map<string, number>();
  for (const w of movies) movieWatches.set(w.titleId, (movieWatches.get(w.titleId) ?? 0) + 1);
  const ratings = new Map(
    getRatingsByTitleIds(userId, [...movieWatches.keys()]).map((r) => [r.titleId, r.stars]),
  );
  const topMovieIds = [...movieWatches.entries()]
    .sort(
      (a, b) =>
        (ratings.get(b[0]) ?? 0) - (ratings.get(a[0]) ?? 0) ||
        b[1] - a[1] ||
        a[0].localeCompare(b[0]),
    )
    .slice(0, 10);

  // Genres: each watch counts for every genre of its title
  const genreCounts = new Map<string, number>();
  for (const g of getGenreNamesByTitleIds([...titleWatches.keys()])) {
    if (g.genreId === ANIMATION_GENRE_ID) continue;
    genreCounts.set(g.name, (genreCounts.get(g.name) ?? 0) + (titleWatches.get(g.titleId) ?? 0));
  }
  const topGenres = [...genreCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([name, watches]) => ({ name, watches }));

  const first = all.reduce<(typeof all)[number] | null>(
    (min, w) => (!min || w.watchedAt < min.watchedAt ? w : min),
    null,
  );

  const neededIds = [
    ...new Set([
      ...topSeriesIds.map(([id]) => id),
      ...topMovieIds.map(([id]) => id),
      ...(first ? [first.titleId] : []),
    ]),
  ];
  const info = new Map(getTitlesByIds(neededIds).map((t) => [t.id, t]));
  const describe = (titleId: string): YearReviewTitle => {
    const t = info.get(titleId);
    return {
      titleId,
      title: t?.title ?? "",
      posterPath: t?.posterPath ?? null,
      backdropPath: t?.backdropPath ?? null,
    };
  };

  const busiest = monthMinutes.indexOf(Math.max(...monthMinutes));
  const favoriteDay = weekdayCounts.indexOf(Math.max(...weekdayCounts));
  const years = getWatchYears(userId);
  if (!years.includes(year)) years.unshift(year);

  return {
    year,
    years: years.sort((a, b) => b - a),
    minutesWatched,
    moviesWatched: movieWatches.size,
    episodesWatched: episodes.length,
    seriesWatched: series.size,
    daysWatched: days.size,
    longestStreakDays: computeStreaks([...days]).longest,
    monthMinutes,
    busiestMonth: minutesWatched > 0 ? busiest + 1 : null,
    favoriteWeekday: all.length > 0 ? favoriteDay : null,
    topSeries: topSeriesIds.map(([id, s]) => ({ ...describe(id), ...s })),
    topMovies: topMovieIds.map(([id, watches]) => ({
      ...describe(id),
      rating: ratings.get(id) ?? null,
      watches,
    })),
    topGenres,
    firstWatch: first
      ? { ...describe(first.titleId), date: localDateString(first.watchedAt) }
      : null,
  };
}
