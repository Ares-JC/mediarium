import { countImdbRatings, replaceImdbRatings } from "@mediarium/db/queries/imdb-ratings";
import { createLogger } from "@mediarium/logger";

import { getSetting, setSetting } from "./settings";

const log = createLogger("imdb-ratings");

/** IMDb's official, free ratings file (personal and non-commercial use), updated daily. */
const RATINGS_URL = "https://datasets.imdbws.com/title.ratings.tsv.gz";
/** Titles with fewer votes are skipped: keeps the table small (~150k rows) and the scores meaningful. */
export const MIN_VOTES = 1000;
const UPDATED_KEY = "imdbRatingsUpdatedAt";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** One line of the file: "tt0111161\t9.3\t2950000". Returns null for the header and bad lines. */
export function parseRatingLine(
  line: string,
  minVotes = MIN_VOTES,
): { imdbId: string; rating: number; votes: number } | null {
  const [imdbId, ratingText, votesText] = line.split("\t");
  if (!imdbId?.startsWith("tt")) return null;
  const rating = Number(ratingText);
  const votes = Number(votesText);
  if (!Number.isFinite(rating) || !Number.isFinite(votes) || votes < minVotes) return null;
  return { imdbId, rating, votes };
}

let running: Promise<void> | null = null;

/** Download IMDb's ratings file (about 8 MB), keep the titles with enough votes, save them. */
export function refreshImdbRatings(): Promise<void> {
  running ??= (async () => {
    const res = await fetch(RATINGS_URL, { signal: AbortSignal.timeout(120_000) });
    if (!res.ok || !res.body) throw new Error(`IMDb ratings download failed (${res.status})`);
    const rows: { imdbId: string; rating: number; votes: number }[] = [];
    const reader = res.body
      .pipeThrough(new DecompressionStream("gzip"))
      .pipeThrough(new TextDecoderStream())
      .getReader();
    let rest = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = (rest + value).split("\n");
      rest = lines.pop() ?? "";
      for (const line of lines) {
        const row = parseRatingLine(line);
        if (row) rows.push(row);
      }
    }
    const last = parseRatingLine(rest);
    if (last) rows.push(last);
    if (rows.length === 0) throw new Error("IMDb ratings file was empty");
    replaceImdbRatings(rows);
    setSetting(UPDATED_KEY, new Date().toISOString());
    log.info(`Saved ${rows.length} IMDb ratings`);
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Refresh when there are none yet or they're over a week old (called at startup and weekly). */
export async function refreshImdbRatingsIfStale(now = Date.now()): Promise<void> {
  const updated = Date.parse(getSetting(UPDATED_KEY) ?? "");
  if (countImdbRatings() > 0 && Number.isFinite(updated) && now - updated < WEEK_MS) return;
  await refreshImdbRatings();
}
