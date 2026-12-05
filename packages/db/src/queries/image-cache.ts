import { eq, inArray } from "drizzle-orm";

import { db } from "../client";
import {
  episodes,
  persons,
  platforms,
  seasons,
  titleAvailability,
  titleCast,
  titles,
} from "../schema";

// ─── Title image paths ───────────────────────────────────────────────

export function getTitleWithPaths(titleId: string) {
  return db
    .select({
      id: titles.id,
      posterPath: titles.posterPath,
      backdropPath: titles.backdropPath,
      type: titles.type,
    })
    .from(titles)
    .where(eq(titles.id, titleId))
    .get();
}

// ─── Season posters ──────────────────────────────────────────────────

export function getSeasonPostersForTitle(titleId: string) {
  return db
    .select({ posterPath: seasons.posterPath })
    .from(seasons)
    .where(eq(seasons.titleId, titleId))
    .all();
}

// ─── Episode stills ──────────────────────────────────────────────────

export function getEpisodeStillsForTitle(titleId: string) {
  return db
    .select({ stillPath: episodes.stillPath })
    .from(episodes)
    .innerJoin(seasons, eq(episodes.seasonId, seasons.id))
    .where(eq(seasons.titleId, titleId))
    .all();
}

// ─── Availability logos ──────────────────────────────────────────────

export function getAvailabilityLogosForTitle(titleId: string) {
  return db
    .select({ logoPath: platforms.logoPath })
    .from(titleAvailability)
    .innerJoin(platforms, eq(titleAvailability.platformId, platforms.id))
    .where(eq(titleAvailability.titleId, titleId))
    .all();
}

// ─── Cast profile paths ─────────────────────────────────────────────

export function getCastProfilePathsForTitle(titleId: string) {
  return db
    .select({ profilePath: persons.profilePath })
    .from(titleCast)
    .innerJoin(persons, eq(titleCast.personId, persons.id))
    .where(eq(titleCast.titleId, titleId))
    .all();
}

// ─── Images still in use ─────────────────────────────────────────────

const KEEP_BATCH = 500;

/**
 * File names of every picture that belongs to the given titles: posters, backdrops, season
 * posters, episode pictures and cast photos. Used to tell which cached files are still needed.
 */
export function getImageFilenamesForTitles(titleIds: string[]): Set<string> {
  const names = new Set<string>();
  const add = (p: string | null) => {
    if (p) names.add(p.startsWith("/") ? p.slice(1) : p);
  };
  for (let i = 0; i < titleIds.length; i += KEEP_BATCH) {
    const batch = titleIds.slice(i, i + KEEP_BATCH);
    for (const r of db
      .select({ posterPath: titles.posterPath, backdropPath: titles.backdropPath })
      .from(titles)
      .where(inArray(titles.id, batch))
      .all()) {
      add(r.posterPath);
      add(r.backdropPath);
    }
    for (const r of db
      .select({ posterPath: seasons.posterPath })
      .from(seasons)
      .where(inArray(seasons.titleId, batch))
      .all())
      add(r.posterPath);
    for (const r of db
      .select({ stillPath: episodes.stillPath })
      .from(episodes)
      .innerJoin(seasons, eq(episodes.seasonId, seasons.id))
      .where(inArray(seasons.titleId, batch))
      .all())
      add(r.stillPath);
    for (const r of db
      .select({ profilePath: persons.profilePath })
      .from(titleCast)
      .innerJoin(persons, eq(titleCast.personId, persons.id))
      .where(inArray(titleCast.titleId, batch))
      .all())
      add(r.profilePath);
  }
  return names;
}
