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
  /** Technical facts for the info window. */
  facts: TitleFacts;
}

export interface TitleFacts {
  /** Production countries as ISO codes ("US", "JP"). */
  countries: string[];
  /** Spoken languages as ISO 639-1 codes. */
  languages: string[];
  budget: number | null;
  revenue: number | null;
  seasons: number | null;
  episodes: number | null;
  lastAirDate: string | null;
  /** Age ratings by country (TV-14 in the US, 12 in Germany…). */
  certifications: { region: string; rating: string }[];
  /** The official site. */
  homepage: string | null;
  /** Kind of show: Scripted, Reality, Documentary, Miniseries… */
  showType: string | null;
}

export const EMPTY_FACTS: TitleFacts = {
  countries: [],
  languages: [],
  budget: null,
  revenue: null,
  seasons: null,
  episodes: null,
  lastAirDate: null,
  certifications: [],
  homepage: null,
  showType: null,
};

export const EMPTY_TITLE_EXTRAS: TitleExtras = {
  tagline: null,
  creators: [],
  networks: [],
  companies: [],
  keywords: [],
  images: [],
  videos: [],
  facts: EMPTY_FACTS,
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
    facts: {
      countries: [
        ...new Set(
          [
            ...(raw.production_countries ?? []).map((c) => c.iso_3166_1 ?? ""),
            ...(raw.origin_country ?? []),
          ].filter((code) => /^[A-Z]{2}$/.test(code)),
        ),
      ].slice(0, 6),
      languages: (raw.spoken_languages ?? [])
        .map((l) => l.iso_639_1 ?? "")
        .filter((code) => /^[a-z]{2}$/.test(code))
        .slice(0, 6),
      budget: raw.budget && raw.budget > 0 ? raw.budget : null,
      revenue: raw.revenue && raw.revenue > 0 ? raw.revenue : null,
      seasons: raw.number_of_seasons ?? null,
      episodes: raw.number_of_episodes ?? null,
      lastAirDate: raw.last_air_date ?? null,
      certifications: mapCertifications(raw),
      homepage: raw.homepage?.startsWith("http") ? raw.homepage : null,
      showType: raw.type ?? null,
    },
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
    facts: parseFacts(row.facts),
  };
}

/** Age ratings by country, one per country (the theatrical one for movies when there are several). */
function mapCertifications(raw: TmdbTitleExtras): TitleFacts["certifications"] {
  const out: TitleFacts["certifications"] = [];
  for (const r of raw.content_ratings?.results ?? []) {
    if (r.iso_3166_1 && r.rating?.trim())
      out.push({ region: r.iso_3166_1, rating: r.rating.trim() });
  }
  for (const r of raw.release_dates?.results ?? []) {
    const dates = (r.release_dates ?? []).filter((d) => d.certification?.trim());
    // 3 = theatrical, then any other with a rating
    const pick = dates.find((d) => d.type === 3) ?? dates[0];
    if (r.iso_3166_1 && pick?.certification) {
      out.push({ region: r.iso_3166_1, rating: pick.certification.trim() });
    }
  }
  return out.slice(0, 40);
}

function parseFacts(text: string | null): TitleFacts {
  if (!text) return EMPTY_FACTS;
  try {
    return { ...EMPTY_FACTS, ...(JSON.parse(text) as Partial<TitleFacts>) };
  } catch {
    return EMPTY_FACTS;
  }
}

/**
 * The Overview tab's extras for a title: from the local copy when it's recent, otherwise one TMDB
 * request whose answer is saved. If TMDB fails, the old copy (or nothing) is used.
 */
export async function getTitleExtras(titleId: string, now = Date.now()): Promise<TitleExtras> {
  const row = getTitleExtrasRow(titleId);
  // Copies saved before the facts existed are fetched again once
  // Copies saved before the newer facts (age ratings, official site) are fetched again once
  if (
    row &&
    row.facts != null &&
    row.facts.includes('"certifications"') &&
    now - row.fetchedAt.getTime() < TITLE_EXTRAS_MAX_AGE_MS
  ) {
    return fromRow(row);
  }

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
      facts: JSON.stringify(extras.facts),
      fetchedAt: new Date(now),
    });
    return extras;
  } catch (err) {
    log.warn(`Could not fetch extras for ${titleId}:`, err);
    return row ? fromRow(row) : EMPTY_TITLE_EXTRAS;
  }
}
