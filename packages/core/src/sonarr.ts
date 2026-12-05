import { createLogger } from "@mediarium/logger";

import { getSetting, setSetting } from "./settings";

const log = createLogger("sonarr");

/**
 * Optional Sonarr connection. Sonarr numbers seasons the way TheTVDB does, which is often the
 * best ordering for anime; with it, a show can be arranged "as on TVDB" without a paid TVDB
 * key. Mediarium only reads from Sonarr.
 */

const URL_KEY = "sonarrUrl";
const API_KEY_KEY = "sonarrApiKey";
const TIMEOUT_MS = 8000;

export interface SonarrConfig {
  url: string;
  apiKey: string;
}

export function getSonarrConfig(): SonarrConfig | null {
  const url = getSetting(URL_KEY);
  const apiKey = getSetting(API_KEY_KEY);
  return url && apiKey ? { url, apiKey } : null;
}

/** What the settings page may see: never the key itself. */
export function getSonarrSettings() {
  return { url: getSetting(URL_KEY) || null, hasApiKey: !!getSetting(API_KEY_KEY) };
}

/** Save the connection. An empty URL disconnects Sonarr; omit the key to keep the saved one. */
export function saveSonarrSettings(url: string, apiKey?: string) {
  const cleanUrl = normalizeUrl(url);
  setSetting(URL_KEY, cleanUrl);
  if (!cleanUrl) setSetting(API_KEY_KEY, "");
  else if (apiKey?.trim()) setSetting(API_KEY_KEY, apiKey.trim());
  seriesCache = null;
}

function normalizeUrl(url: string) {
  const trimmed = url.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

async function sonarrGet<T>(config: SonarrConfig, path: string): Promise<T> {
  const res = await fetch(`${config.url}/api/v3${path}`, {
    headers: { "X-Api-Key": config.apiKey, Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.status === 401) throw new Error("Sonarr rejected the API key");
  if (!res.ok) throw new Error(`Sonarr answered ${res.status}`);
  return (await res.json()) as T;
}

/** Check a connection (the given values, or the saved ones for anything left empty). */
export async function testSonarr(url?: string, apiKey?: string) {
  const saved = getSonarrConfig();
  const config = {
    url: url?.trim() ? normalizeUrl(url) : (saved?.url ?? ""),
    apiKey: apiKey?.trim() || saved?.apiKey || "",
  };
  if (!config.url || !config.apiKey) {
    return { ok: false, error: "Missing URL or API key" };
  }
  try {
    const status = await sonarrGet<{ version?: string; appName?: string }>(
      config,
      "/system/status",
    );
    return { ok: true, version: status.version };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === "TimeoutError"
          ? "Sonarr didn't answer in time"
          : err.message
        : String(err);
    return { ok: false, error: message };
  }
}

interface SonarrSeries {
  id: number;
  title: string;
  tvdbId?: number;
  tmdbId?: number;
}

export interface SonarrEpisode {
  seasonNumber: number;
  episodeNumber: number;
  /** Running number across all seasons (anime), e.g. One Piece S23E25 = 1180. */
  absoluteEpisodeNumber?: number;
  airDate?: string;
  title?: string;
}

let seriesCache: { at: number; list: SonarrSeries[] } | null = null;
const SERIES_CACHE_MS = 10 * 60_000;

/** The Sonarr series for a show, matched by TVDB ID (or TMDB ID), or null if it isn't there. */
export async function findSonarrSeries(ids: { tvdbId: number | null; tmdbId: number }) {
  const config = getSonarrConfig();
  if (!config) return null;
  if (!seriesCache || Date.now() - seriesCache.at > SERIES_CACHE_MS) {
    seriesCache = { at: Date.now(), list: await sonarrGet<SonarrSeries[]>(config, "/series") };
  }
  return (
    seriesCache.list.find((s) => ids.tvdbId != null && s.tvdbId === ids.tvdbId) ??
    seriesCache.list.find((s) => s.tmdbId === ids.tmdbId) ??
    null
  );
}

export async function getSonarrEpisodes(seriesId: number) {
  const config = getSonarrConfig();
  if (!config) return [];
  return sonarrGet<SonarrEpisode[]>(config, `/episode?seriesId=${seriesId}`);
}

export interface TmdbEpisodeRef {
  seasonNumber: number;
  episodeNumber: number;
  airDate: string | null;
}

const DAY = 86_400_000;
const dateDiff = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / DAY;

type MatchedSeasons = {
  seasonNumber: number;
  /** TMDB [season, episode] of each episode, in TVDB's order. */
  episodes: [number, number][];
  /** TVDB's episode number of each of them (same order), to translate TVDB numbering. */
  tvdbEpisodes: number[];
}[];

type Pair = { tvdbSeason: number; tvdbEpisode: number; tmdb: TmdbEpisodeRef };

const byOrder = <T extends { seasonNumber: number; episodeNumber: number }>(a: T, b: T) =>
  a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber;

function toSeasons(pairs: Pair[]): MatchedSeasons {
  const seasons = new Map<number, Pair[]>();
  for (const pair of pairs) {
    const list = seasons.get(pair.tvdbSeason) ?? [];
    list.push(pair);
    seasons.set(pair.tvdbSeason, list);
  }
  return (
    [...seasons.entries()]
      // Specials (0) after the regular seasons
      .sort(([a], [b]) => (a === 0 ? 1 : 0) - (b === 0 ? 1 : 0) || a - b)
      .map(([seasonNumber, list]) => {
        // Keep TVDB's order within the season
        const ordered = [...list].sort((x, y) => x.tvdbEpisode - y.tvdbEpisode);
        return {
          seasonNumber,
          episodes: ordered.map(
            (p) => [p.tmdb.seasonNumber, p.tmdb.episodeNumber] as [number, number],
          ),
          tvdbEpisodes: ordered.map((p) => p.tvdbEpisode),
        };
      })
  );
}

/**
 * Anime: pair by running number. Sonarr's absolute number N is about TMDB's Nth regular episode;
 * the few around it are compared by air date, so an episode one site counts and the other doesn't
 * (a recap, a special) doesn't shift everything after it. Returns null when absolute numbers are
 * missing or the air dates don't line up.
 */
function matchByAbsolute(tvdb: SonarrEpisode[], tmdb: TmdbEpisodeRef[]) {
  const regular = tvdb.filter((e) => e.seasonNumber > 0);
  const withAbsolute = tvdb.filter((e) => e.absoluteEpisodeNumber != null);
  if (regular.length === 0 || withAbsolute.length < regular.length * 0.8) return null;
  const used = new Set<number>();
  const pairs: Pair[] = [];
  let dated = 0;
  let offDate = 0;
  // How far TMDB's numbering has drifted from TVDB's so far (episodes only one site counts)
  let offset = 0;
  const ordered = [...withAbsolute].sort(
    (x, y) => (x.absoluteEpisodeNumber ?? 0) - (y.absoluteEpisodeNumber ?? 0),
  );
  for (const ep of ordered) {
    const index = (ep.absoluteEpisodeNumber ?? 0) - 1 + offset;
    let best = -1;
    let bestDiff = Number.POSITIVE_INFINITY;
    for (let k = Math.max(0, index - 3); k <= Math.min(tmdb.length - 1, index + 3); k++) {
      if (used.has(k)) continue;
      const candidate = tmdb[k];
      const diff =
        ep.airDate && candidate?.airDate
          ? dateDiff(ep.airDate, candidate.airDate)
          : Math.abs(k - index);
      // Prefer the same air date; otherwise the expected position
      const score = diff + Math.abs(k - index) * 0.01;
      if (score < bestDiff) {
        bestDiff = score;
        best = k;
      }
    }
    const match = tmdb[best];
    if (best < 0 || !match) continue;
    if (ep.airDate && match.airDate) {
      dated++;
      if (dateDiff(ep.airDate, match.airDate) > 14) offDate++;
    }
    used.add(best);
    offset += best - index;
    pairs.push({ tvdbSeason: ep.seasonNumber, tvdbEpisode: ep.episodeNumber, tmdb: match });
  }
  if (pairs.length === 0 || (dated > 0 && offDate / dated > 0.1)) return null;
  return pairs;
}

/**
 * TVDB's episodes in running order: regular episodes by season and number, plus the specials that
 * carry a running number (episodes TMDB counts as regular, like One Piece 590) at that number.
 */
function tvdbRunningOrder(sorted: SonarrEpisode[]) {
  const keyed: { ep: SonarrEpisode; key: number }[] = [];
  let last = 0;
  for (const ep of sorted) {
    if (ep.seasonNumber === 0) continue;
    const key = ep.absoluteEpisodeNumber ?? last + 0.001;
    last = key;
    keyed.push({ ep, key });
  }
  for (const ep of sorted) {
    if (ep.seasonNumber === 0 && ep.absoluteEpisodeNumber != null) {
      keyed.push({ ep, key: ep.absoluteEpisodeNumber - 0.0001 });
    }
  }
  return keyed.sort((a, b) => a.key - b.key).map((k) => k.ep);
}

/**
 * Pair by position when both lists have the same episodes in the same order (TMDB may list a few
 * newer ones at the end): checked with air dates. Returns null when they don't line up.
 */
function lineUpByPosition(running: SonarrEpisode[], tmdb: TmdbEpisodeRef[]) {
  if (running.length === 0 || tmdb.length < running.length) return null;
  if (tmdb.length - running.length > Math.max(3, running.length * 0.02)) return null;
  let dated = 0;
  let offDate = 0;
  running.forEach((ep, i) => {
    const other = tmdb[i]?.airDate;
    if (ep.airDate && other) {
      dated++;
      if (dateDiff(ep.airDate, other) > 3) offDate++;
    }
  });
  if (dated > 0 && offDate / dated > 0.05) return null;
  return running.map((ep, i): Pair => ({
    tvdbSeason: ep.seasonNumber,
    tvdbEpisode: ep.episodeNumber,
    tmdb: tmdb[i] as TmdbEpisodeRef,
  }));
}

/** TVDB specials without a running number: paired with TMDB's specials by air date. */
function matchSpecials(tvdbSpecials: SonarrEpisode[], tmdbSpecials: TmdbEpisodeRef[]) {
  const used = new Set<TmdbEpisodeRef>();
  const pairs: Pair[] = [];
  for (const ep of tvdbSpecials) {
    if (!ep.airDate) continue;
    const airDate = ep.airDate;
    const match = tmdbSpecials
      .filter((s) => !used.has(s) && s.airDate && dateDiff(airDate, s.airDate) <= 2)
      .sort((x, y) => dateDiff(airDate, x.airDate ?? "") - dateDiff(airDate, y.airDate ?? ""))[0];
    if (!match) continue;
    used.add(match);
    pairs.push({ tvdbSeason: 0, tvdbEpisode: ep.episodeNumber, tmdb: match });
  }
  return pairs;
}

/** Pair in order, using air dates so an episode only one side has doesn't shift the rest. */
function matchByOrder(tvdb: SonarrEpisode[], tmdb: TmdbEpisodeRef[]) {
  const pairs: Pair[] = [];
  let j = 0;
  for (const ep of tvdb) {
    if (j >= tmdb.length) break;
    let target = j;
    const here = tmdb[j];
    if (ep.airDate && here?.airDate && dateDiff(ep.airDate, here.airDate) > 3) {
      // Look a little ahead for the same air date
      for (let k = j + 1; k < Math.min(tmdb.length, j + 6); k++) {
        const candidate = tmdb[k]?.airDate;
        if (candidate && dateDiff(ep.airDate, candidate) <= 1) {
          target = k;
          break;
        }
      }
      // TVDB has an episode TMDB doesn't (it aired well before TMDB's next one): skip it
      if (target === j && Date.parse(ep.airDate) < Date.parse(here.airDate) - 3 * DAY) continue;
    }
    const match = tmdb[target];
    if (!match) continue;
    j = target + 1;
    pairs.push({ tvdbSeason: ep.seasonNumber, tvdbEpisode: ep.episodeNumber, tmdb: match });
  }
  return pairs;
}

/**
 * Pair TVDB-numbered episodes (from Sonarr) with TMDB's episodes: by running (absolute) number
 * when Sonarr has it, as for anime, otherwise in order checking air dates. TVDB's specials are
 * kept as a specials season (0): those with a running number (an episode TMDB counts as regular,
 * like One Piece 590) by that number, the rest matched to TMDB's specials by air date. Returns
 * the seasons as TVDB numbers them, each listing TMDB [season, episode] pairs.
 */
export function matchSonarrToTmdb(
  sonarrEpisodes: SonarrEpisode[],
  tmdbEpisodes: TmdbEpisodeRef[],
): MatchedSeasons {
  const sorted = [...sonarrEpisodes].sort(byOrder);
  const tmdb = tmdbEpisodes.filter((e) => e.seasonNumber > 0).sort(byOrder);
  const tmdbSpecials = tmdbEpisodes.filter((e) => e.seasonNumber === 0).sort(byOrder);

  // Best case: TVDB's episodes in running order line up one to one with TMDB's (TMDB may have a
  // few newer ones at the end). Then pairing by position is exact, whatever each site calls a
  // special or a season.
  const running = tvdbRunningOrder(sorted);
  const pairs =
    lineUpByPosition(running, tmdb) ?? matchByAbsolute(sorted, tmdb) ?? matchByOrder(running, tmdb);
  const remainingSpecials = sorted.filter(
    (e) => e.seasonNumber === 0 && e.absoluteEpisodeNumber == null,
  );
  return toSeasons([...pairs, ...matchSpecials(remainingSpecials, tmdbSpecials)]);
}

export function logSonarrError(context: string, err: unknown) {
  log.warn(`${context}: ${err instanceof Error ? err.message : String(err)}`);
}
