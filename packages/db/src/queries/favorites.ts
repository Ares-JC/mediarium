import { and, desc, eq } from "drizzle-orm";

import { db } from "../client";
import { titles, userFavorites } from "../schema";

export function addFavorite(userId: string, titleId: string, favoritedAt: Date): void {
  db.insert(userFavorites)
    .values({ userId, titleId, favoritedAt })
    .onConflictDoNothing({ target: [userFavorites.userId, userFavorites.titleId] })
    .run();
}

export function removeFavorite(userId: string, titleId: string): void {
  db.delete(userFavorites)
    .where(and(eq(userFavorites.userId, userId), eq(userFavorites.titleId, titleId)))
    .run();
}

/** The user's favorites, newest first, with what a poster card needs. */
export function listFavorites(userId: string) {
  return db
    .select({
      id: titles.id,
      type: titles.type,
      title: titles.title,
      posterPath: titles.posterPath,
      posterThumbHash: titles.posterThumbHash,
      releaseDate: titles.releaseDate,
      firstAirDate: titles.firstAirDate,
      voteAverage: titles.voteAverage,
      favoritedAt: userFavorites.favoritedAt,
    })
    .from(userFavorites)
    .innerJoin(titles, eq(userFavorites.titleId, titles.id))
    .where(eq(userFavorites.userId, userId))
    .orderBy(desc(userFavorites.favoritedAt))
    .all();
}
