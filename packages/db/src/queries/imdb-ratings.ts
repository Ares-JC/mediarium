import { count, eq, isNotNull } from "drizzle-orm";

import { db } from "../client";
import { imdbRatings } from "../schema";

const BATCH = 500;

export function getImdbRating(imdbId: string) {
  return db.select().from(imdbRatings).where(eq(imdbRatings.imdbId, imdbId)).get();
}

export function countImdbRatings(): number {
  return db.select({ n: count() }).from(imdbRatings).get()?.n ?? 0;
}

/** Replace every saved IMDb score with a fresh set, in one transaction. */
export function replaceImdbRatings(rows: { imdbId: string; rating: number; votes: number }[]) {
  db.transaction((tx) => {
    tx.delete(imdbRatings).where(isNotNull(imdbRatings.imdbId)).run();
    for (let i = 0; i < rows.length; i += BATCH) {
      tx.insert(imdbRatings)
        .values(rows.slice(i, i + BATCH))
        .run();
    }
  });
}
