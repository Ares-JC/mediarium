import { eq } from "drizzle-orm";

import { db } from "../client";
import { titleExtras } from "../schema";

export type TitleExtrasRow = typeof titleExtras.$inferSelect;

export function getTitleExtrasRow(titleId: string): TitleExtrasRow | undefined {
  return db.select().from(titleExtras).where(eq(titleExtras.titleId, titleId)).get();
}

export function saveTitleExtras(row: TitleExtrasRow): void {
  const { titleId: _titleId, ...rest } = row;
  db.insert(titleExtras)
    .values(row)
    .onConflictDoUpdate({ target: titleExtras.titleId, set: rest })
    .run();
}
