import { MDBLIST_API_KEY } from "@mediarium/config";
import { getTitleById } from "@mediarium/db/queries/title";
import {
  clearTitleRatings,
  getTitleRatingsRow,
  saveTitleRatings,
} from "@mediarium/db/queries/title-ratings";
import { createLogger } from "@mediarium/logger";

import { getSetting, setSetting } from "./settings";

const log = createLogger("ratings");

const KEY_SETTING = "mdblistApiKey";
/** Scores change slowly: fetched again after a week (a title opened often costs 1 call a week). */
export const RATINGS_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
/** After a failed lookup, wait a day before trying that title again. */
const RETRY_AFTER_MS = 24 * 60 * 60 * 1000;

export interface TitleRatings {
  /** IMDb, 0–10 */
  imdb: number | null;
  imdbVotes: number | null;
  /** Rotten Tomatoes critics (Tomatometer), 0–100 */
  tomatoes: number | null;
  /** Rotten Tomatoes audience (Popcornmeter), 0–100 */
  popcorn: number | null;
  /** Metacritic, 0–100 */
  metacritic: number | null;
  /** Letterboxd, 0–5 */
  letterboxd: number | null;
  imdbId: string | null;
}

export const EMPTY_RATINGS: TitleRatings = {
  imdb: null,
  imdbVotes: null,
  tomatoes: null,
  popcorn: null,
  metacritic: null,
  letterboxd: null,
  imdbId: null,
};

/** The MDBList key: the one saved in Settings, else MDBLIST_API_KEY from the environment. */
export function getMdblistApiKey(): string {
  return getSetting(KEY_SETTING)?.trim() || MDBLIST_API_KEY;
}

/** Where the key comes from, and its last 4 characters (it's never shown whole). */
export function describeMdblistApiKey(): {
  configured: boolean;
  source: "settings" | "env" | null;
  last4: string | null;
} {
  const saved = getSetting(KEY_SETTING)?.trim();
  const key = saved || MDBLIST_API_KEY;
  return {
    configured: key !== "",
    source: saved ? "settings" : MDBLIST_API_KEY ? "env" : null,
    last4: key ? key.slice(-4) : null,
  };
}

/** Save (or, with null/empty, remove) the key. Saved scores are dropped so they're fetched anew. */
export function setMdblistApiKey(key: string | null): void {
  const next = key?.trim() ?? "";
  setSetting(KEY_SETTING, next);
  clearTitleRatings();
  log.info(next ? "MDBList key saved" : "MDBList key removed");
}

type MdblistAnswer = {
  ids?: { imdb?: string | null };
  imdbid?: string | null;
  ratings?: {
    source?: string;
    value?: number | null;
    score?: number | null;
    votes?: number | null;
  }[];
  error?: string;
};

/** Turns MDBList's answer into the scores shown on a title page (missing or 0 → null). */
export function mapMdblistRatings(raw: MdblistAnswer): TitleRatings {
  const find = (source: string) => raw.ratings?.find((r) => r.source === source);
  const value = (source: string) => {
    const v = find(source)?.value;
    return typeof v === "number" && v > 0 ? v : null;
  };
  const votes = find("imdb")?.votes;
  return {
    imdb: value("imdb"),
    imdbVotes: typeof votes === "number" && votes > 0 ? votes : null,
    tomatoes: value("tomatoes"),
    popcorn: value("popcorn"),
    metacritic: value("metacritic"),
    letterboxd: value("letterboxd"),
    imdbId: raw.ids?.imdb ?? raw.imdbid ?? null,
  };
}

async function fetchMdblist(
  tmdbId: number,
  type: "movie" | "tv",
  apiKey: string,
): Promise<{ ok: true; data: MdblistAnswer } | { ok: false; reason: string }> {
  const kind = type === "tv" ? "show" : "movie";
  const url = `https://api.mdblist.com/tmdb/${kind}/${tmdbId}?apikey=${encodeURIComponent(apiKey)}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const body = (await res.json().catch(() => null)) as MdblistAnswer | null;
    if (!res.ok || !body || body.error) {
      return { ok: false, reason: body?.error ?? `HTTP ${res.status}` };
    }
    return { ok: true, data: body };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : "network error" };
  }
}

/** Checks a key with one lookup (a well-known film). Returns null when it works, else why not. */
export async function testMdblistApiKey(key: string): Promise<string | null> {
  const result = await fetchMdblist(603, "movie", key.trim());
  return result.ok ? null : result.reason;
}

function parseStored(text: string | null): TitleRatings {
  if (!text) return EMPTY_RATINGS;
  try {
    return { ...EMPTY_RATINGS, ...(JSON.parse(text) as Partial<TitleRatings>) };
  } catch {
    return EMPTY_RATINGS;
  }
}

/**
 * A title's scores from other sites. Without a key: nothing (the page shows only TMDB's score).
 * With one: the saved scores while they're fresh, else one MDBList lookup, saved for a week.
 */
export async function getTitleRatings(titleId: string, now = new Date()): Promise<TitleRatings> {
  const apiKey = getMdblistApiKey();
  if (!apiKey) return EMPTY_RATINGS;

  const stored = getTitleRatingsRow(titleId);
  if (stored && now.getTime() - stored.fetchedAt.getTime() < RATINGS_MAX_AGE_MS) {
    return parseStored(stored.ratings);
  }

  const title = getTitleById(titleId);
  if (!title?.tmdbId) return parseStored(stored?.ratings ?? null);

  const result = await fetchMdblist(title.tmdbId, title.type as "movie" | "tv", apiKey);
  if (!result.ok) {
    log.debug(`MDBList lookup failed for "${title.title}": ${result.reason}`);
    // Keep what we had; try again tomorrow rather than on every visit
    saveTitleRatings({
      titleId,
      ratings: stored?.ratings ?? null,
      fetchedAt: new Date(now.getTime() - RATINGS_MAX_AGE_MS + RETRY_AFTER_MS),
    });
    return parseStored(stored?.ratings ?? null);
  }
  const ratings = mapMdblistRatings(result.data);
  saveTitleRatings({ titleId, ratings: JSON.stringify(ratings), fetchedAt: now });
  return ratings;
}
