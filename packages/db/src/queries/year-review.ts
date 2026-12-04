import { and, eq, gte, inArray, lt, sql } from "drizzle-orm";

import { db } from "../client";
import {
  episodes,
  genres,
  seasons,
  titleGenres,
  titles,
  userEpisodeWatches,
  userMovieWatches,
  userRatings,
} from "../schema";

/**
 * Every movie and episode watch between `from` (included) and `to` (excluded), with the title it
 * belongs to and its minutes. Rewatches are separate rows.
 */
export function getWatchesBetween(userId: string, from: Date, to: Date) {
  const movies = db
    .select({
      titleId: userMovieWatches.titleId,
      watchedAt: userMovieWatches.watchedAt,
      minutes: sql<number>`coalesce(${titles.runtimeMinutes}, 0)`,
    })
    .from(userMovieWatches)
    .innerJoin(titles, eq(titles.id, userMovieWatches.titleId))
    .where(
      and(
        eq(userMovieWatches.userId, userId),
        gte(userMovieWatches.watchedAt, from),
        lt(userMovieWatches.watchedAt, to),
      ),
    )
    .all();

  const eps = db
    .select({
      titleId: seasons.titleId,
      episodeId: userEpisodeWatches.episodeId,
      watchedAt: userEpisodeWatches.watchedAt,
      // The episode's own runtime, else the show's typical one
      minutes: sql<number>`coalesce(${episodes.runtimeMinutes}, ${titles.runtimeMinutes}, 0)`,
    })
    .from(userEpisodeWatches)
    .innerJoin(episodes, eq(episodes.id, userEpisodeWatches.episodeId))
    .innerJoin(seasons, eq(seasons.id, episodes.seasonId))
    .innerJoin(titles, eq(titles.id, seasons.titleId))
    .where(
      and(
        eq(userEpisodeWatches.userId, userId),
        gte(userEpisodeWatches.watchedAt, from),
        lt(userEpisodeWatches.watchedAt, to),
      ),
    )
    .all();

  return { movies, episodes: eps };
}

/** Genre names of each title (in the metadata language). */
export function getGenreNamesByTitleIds(titleIds: string[]) {
  if (titleIds.length === 0) return [];
  return db
    .select({ titleId: titleGenres.titleId, genreId: genres.id, name: genres.name })
    .from(titleGenres)
    .innerJoin(genres, eq(genres.id, titleGenres.genreId))
    .where(inArray(titleGenres.titleId, titleIds))
    .all();
}

/** The years (local time) with at least one watch, newest first. */
export function getWatchYears(userId: string): number[] {
  const rows = db.all<{ year: string }>(sql`
    SELECT year FROM (
      SELECT strftime('%Y', ${userMovieWatches.watchedAt}, 'unixepoch', 'localtime') AS year
      FROM ${userMovieWatches} WHERE ${userMovieWatches.userId} = ${userId}
      UNION
      SELECT strftime('%Y', ${userEpisodeWatches.watchedAt}, 'unixepoch', 'localtime') AS year
      FROM ${userEpisodeWatches} WHERE ${userEpisodeWatches.userId} = ${userId}
    ) ORDER BY year DESC
  `);
  return rows.map((r) => Number(r.year)).filter((y) => Number.isFinite(y));
}

/** The user's star ratings for these titles. */
export function getRatingsByTitleIds(userId: string, titleIds: string[]) {
  if (titleIds.length === 0) return [];
  return db
    .select({ titleId: userRatings.titleId, stars: userRatings.ratingStars })
    .from(userRatings)
    .where(and(eq(userRatings.userId, userId), inArray(userRatings.titleId, titleIds)))
    .all();
}
