import { eq, isNotNull } from "drizzle-orm";

import { db } from "../client";
import { titleRatings } from "../schema";

export type TitleRatingsRow = typeof titleRatings.$inferSelect;

export function getTitleRatingsRow(titleId: string): TitleRatingsRow | undefined {
  return db.select().from(titleRatings).where(eq(titleRatings.titleId, titleId)).get();
}

export function saveTitleRatings(row: TitleRatingsRow): void {
  const { titleId: _titleId, ...rest } = row;
  db.insert(titleRatings)
    .values(row)
    .onConflictDoUpdate({ target: titleRatings.titleId, set: rest })
    .run();
}

/** Forget every saved score (a new key fetches them again). */
export function clearTitleRatings(): void {
  db.delete(titleRatings).where(isNotNull(titleRatings.fetchedAt)).run();
}
