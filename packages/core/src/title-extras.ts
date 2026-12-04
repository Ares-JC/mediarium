import { getTitleById } from "@mediarium/db/queries/title";
import { getTitleExtrasRow, saveTitleExtras } from "@mediarium/db/queries/title-extras";
import { createLogger } from "@mediarium/logger";
import { getTitleExtras as fetchTmdbExtras, type TmdbTitleExtras } from "@mediarium/tmdb/client";

const log = createLogger("title-extras");

/** How long the extras are kept before they're fetched again (they rarely change). */
export const TITLE_EXTRAS_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const MAX_IMAGES = 16;
const MAX_VIDEOS = 10;
const MAX_KEYWORDS = 20;
/** Video kinds worth showing, best first. */
const VIDEO_TYPES = ["Trailer", "Teaser", "Clip", "Featurette", "Behind the Scenes"];

export interface TitleExtras {
  tagline: string | null;
  creators: { tmdbId: number; name: string; profilePath: string | null }[];
  networks: { tmdbId: number; name: string; logoPath: string | null }[];
  companies: { tmdbId: number; name: string; logoPath: string | null }[];
  keywords: { id: number; name: string }[];
  images: { path: string; width: number; height: number }[];
  videos: { key: string; name: string; type: string }[];
}

export const EMPTY_TITLE_EXTRAS: TitleExtras = {
  tagline: null,
  creators: [],
  networks: [],
  companies: [],
  keywords: [],
  images: [],
  videos: [],
};

/** Turns TMDB's answer into what the Overview tab shows: trimmed, sorted and capped. */
export function mapTitleExtras(raw: TmdbTitleExtras): TitleExtras {
  const named = <T extends { id: number; name?: string }>(list: T[] | undefined) =>
    (list ?? []).filter((item) => item.name?.trim());

  const videos = (raw.videos?.results ?? [])
    .filter((v) => v.site === "YouTube" && v.key && VIDEO_TYPES.includes(v.type ?? ""))
    .sort(
      (a, b) =>
        VIDEO_TYPES.indexOf(a.type ?? "") - VIDEO_TYPES.indexOf(b.type ?? "") ||
        Number(b.official ?? false) - Number(a.official ?? false) ||
        (b.published_at ?? "").localeCompare(a.published_at ?? ""),
    )
    .slice(0, MAX_VIDEOS)
    .map((v) => ({ key: v.key, name: v.name ?? "", type: v.type ?? "" }));

  // Pictures without text first (they look best), then the best voted
  const images = (raw.images?.backdrops ?? [])
    .slice()
    .sort(
      (a, b) =>
        Number(a.iso_639_1 != null) - Number(b.iso_639_1 != null) ||
        (b.vote_average ?? 0) - (a.vote_average ?? 0),
    )
    .slice(0, MAX_IMAGES)
    .map((img) => ({ path: img.file_path, width: img.width ?? 1280, height: img.height ?? 720 }));

  return {
    tagline: raw.tagline?.trim() || null,
    creators: named(raw.created_by).map((p) => ({
      tmdbId: p.id,
      name: p.name ?? "",
      profilePath: p.profile_path ?? null,
    })),
    networks: named(raw.networks).map((n) => ({
      tmdbId: n.id,
      name: n.name ?? "",
      logoPath: n.logo_path ?? null,
    })),
    companies: named(raw.production_companies)
      .slice(0, 6)
      .map((c) => ({ tmdbId: c.id, name: c.name ?? "", logoPath: c.logo_path ?? null })),
    keywords: (raw.keywords?.keywords ?? raw.keywords?.results ?? []).slice(0, MAX_KEYWORDS),
    images,
    videos,
  };
}

function parseList<T>(text: string | null): T[] {
  if (!text) return [];
  try {
    const value = JSON.parse(text) as unknown;
    return Array.isArray(value) ? (value as T[]) : [];
  } catch {
    return [];
  }
}

function fromRow(row: NonNullable<ReturnType<typeof getTitleExtrasRow>>): TitleExtras {
  return {
    tagline: row.tagline,
    creators: parseList(row.creators),
    networks: parseList(row.networks),
    companies: parseList(row.companies),
    keywords: parseList(row.keywords),
    images: parseList(row.images),
    videos: parseList(row.videos),
  };
}

/**
 * The Overview tab's extras for a title: from the local copy when it's recent, otherwise one TMDB
 * request whose answer is saved. If TMDB fails, the old copy (or nothing) is used.
 */
export async function getTitleExtras(titleId: string, now = Date.now()): Promise<TitleExtras> {
  const row = getTitleExtrasRow(titleId);
  if (row && now - row.fetchedAt.getTime() < TITLE_EXTRAS_MAX_AGE_MS) return fromRow(row);

  const title = getTitleById(titleId);
  if (!title) return EMPTY_TITLE_EXTRAS;
  try {
    const extras = mapTitleExtras(await fetchTmdbExtras(title.tmdbId, title.type));
    saveTitleExtras({
      titleId,
      tagline: extras.tagline,
      creators: JSON.stringify(extras.creators),
      networks: JSON.stringify(extras.networks),
      companies: JSON.stringify(extras.companies),
      keywords: JSON.stringify(extras.keywords),
      images: JSON.stringify(extras.images),
      videos: JSON.stringify(extras.videos),
      fetchedAt: new Date(now),
    });
    return extras;
  } catch (err) {
    log.warn(`Could not fetch extras for ${titleId}:`, err);
    return row ? fromRow(row) : EMPTY_TITLE_EXTRAS;
  }
}
