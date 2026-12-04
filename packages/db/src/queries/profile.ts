import { and, desc, eq, isNotNull, sql } from "drizzle-orm";

import { db } from "../client";
import { episodes, seasons, titles, userEpisodeWatches, userMovieWatches } from "../schema";

/** All-time counts and watch time (minutes) for the profile page. Rewatches add time. */
export function getProfileTotals(userId: string) {
  const [movies] = db
    .select({
      watched: sql<number>`count(distinct ${userMovieWatches.titleId})`,
      minutes: sql<number>`coalesce(sum(${titles.runtimeMinutes}), 0)`,
    })
    .from(userMovieWatches)
    .innerJoin(titles, eq(titles.id, userMovieWatches.titleId))
    .where(eq(userMovieWatches.userId, userId))
    .all();

  const [eps] = db
    .select({
      watched: sql<number>`count(distinct ${userEpisodeWatches.episodeId})`,
      series: sql<number>`count(distinct ${seasons.titleId})`,
      // The episode's own runtime, else the show's typical one
      minutes: sql<number>`coalesce(sum(coalesce(${episodes.runtimeMinutes}, ${titles.runtimeMinutes}, 0)), 0)`,
    })
    .from(userEpisodeWatches)
    .innerJoin(episodes, eq(episodes.id, userEpisodeWatches.episodeId))
    .innerJoin(seasons, eq(seasons.id, episodes.seasonId))
    .innerJoin(titles, eq(titles.id, seasons.titleId))
    .where(eq(userEpisodeWatches.userId, userId))
    .all();

  return {
    moviesWatched: movies?.watched ?? 0,
    movieMinutes: movies?.minutes ?? 0,
    episodesWatched: eps?.watched ?? 0,
    seriesWatched: eps?.series ?? 0,
    episodeMinutes: eps?.minutes ?? 0,
  };
}

/** Every local day (YYYY-MM-DD) with at least one movie or episode watched, newest first. */
export function getWatchDays(userId: string): string[] {
  const rows = db.all<{ day: string }>(sql`
    SELECT day FROM (
      SELECT strftime('%Y-%m-%d', ${userMovieWatches.watchedAt}, 'unixepoch', 'localtime') AS day
      FROM ${userMovieWatches} WHERE ${userMovieWatches.userId} = ${userId}
      UNION
      SELECT strftime('%Y-%m-%d', ${userEpisodeWatches.watchedAt}, 'unixepoch', 'localtime') AS day
      FROM ${userEpisodeWatches} WHERE ${userEpisodeWatches.userId} = ${userId}
    ) ORDER BY day DESC
  `);
  return rows.map((r) => r.day);
}

/** The series the user has watched the most episodes of (with a backdrop), for the profile cover. */
export function getMostWatchedSeries(userId: string) {
  const [row] = db
    .select({
      id: titles.id,
      title: titles.title,
      backdropPath: titles.backdropPath,
      backdropThumbHash: titles.backdropThumbHash,
      watches: sql<number>`count(*)`,
    })
    .from(userEpisodeWatches)
    .innerJoin(episodes, eq(episodes.id, userEpisodeWatches.episodeId))
    .innerJoin(seasons, eq(seasons.id, episodes.seasonId))
    .innerJoin(titles, eq(titles.id, seasons.titleId))
    .where(and(eq(userEpisodeWatches.userId, userId), isNotNull(titles.backdropPath)))
    .groupBy(titles.id)
    .orderBy(desc(sql`count(*)`))
    .limit(1)
    .all();
  return row ?? null;
}
