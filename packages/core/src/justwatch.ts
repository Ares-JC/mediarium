import { createLogger } from "@mediarium/logger";

const log = createLogger("justwatch");

const ENDPOINT = "https://apis.justwatch.com/graphql";
const TIMEOUT_MS = 8000;

/** A direct link to a title on one service (Netflix, Crunchyroll…), from JustWatch. */
export interface DirectLink {
  /** JustWatch's id for the service; the same number TMDB uses for its providers. */
  packageId: number | null;
  serviceName: string;
  kind: "stream" | "purchase";
  url: string;
}

const STREAM_TYPES = new Set(["FLATRATE", "FREE", "ADS"]);
const PURCHASE_TYPES = new Set(["RENT", "BUY"]);

const query = (withPackageId: boolean) => `
query($c: Country!, $l: Language!, $q: String!) {
  popularTitles(country: $c, first: 8, filter: { searchQuery: $q }) {
    edges { node {
      objectType
      content(country: $c, language: $l) { externalIds { tmdbId } }
      offers(country: $c, platform: WEB) {
        monetizationType standardWebURL package { ${withPackageId ? "packageId " : ""}clearName }
      }
    } }
  }
}`;

interface Offer {
  monetizationType?: string;
  standardWebURL?: string;
  package?: { packageId?: number; clearName?: string };
}
interface Response {
  errors?: unknown[];
  data?: {
    popularTitles?: {
      edges?: {
        node?: {
          objectType?: string;
          content?: { externalIds?: { tmdbId?: string | null } };
          offers?: Offer[];
        };
      }[];
    };
  };
}

async function search(country: string, text: string, withPackageId: boolean): Promise<Response> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      query: query(withPackageId),
      variables: { c: country, l: "en", q: text },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`JustWatch answered ${res.status}`);
  return (await res.json()) as Response;
}

/**
 * Direct links to a title on each service in a country, found by searching JustWatch and
 * matching the exact TMDB id. Unofficial: on any problem it returns [] and Mediarium keeps using the
 * service's search page instead.
 */
export async function getDirectLinks(
  tmdbId: number,
  type: "movie" | "tv",
  searchText: string,
  country: string,
): Promise<DirectLink[]> {
  if (!searchText.trim()) return [];
  try {
    let response = await search(country, searchText, true);
    // If JustWatch ever drops the service id, match the services by name instead
    if (response.errors?.length) response = await search(country, searchText, false);
    if (response.errors?.length) return [];

    const wanted = type === "movie" ? "MOVIE" : "SHOW";
    const node = response.data?.popularTitles?.edges
      ?.map((edge) => edge.node)
      .find(
        (n) => n?.objectType === wanted && n.content?.externalIds?.tmdbId === String(tmdbId),
      );
    if (!node) return [];

    const links: DirectLink[] = [];
    const seen = new Set<string>();
    for (const offer of node.offers ?? []) {
      const url = offer.standardWebURL;
      const monetization = offer.monetizationType ?? "";
      const kind = STREAM_TYPES.has(monetization)
        ? "stream"
        : PURCHASE_TYPES.has(monetization)
          ? "purchase"
          : null;
      if (!url || !kind || !url.startsWith("https://")) continue;
      const serviceName = offer.package?.clearName ?? "";
      const key = `${offer.package?.packageId ?? serviceName}|${kind}`;
      if (seen.has(key)) continue;
      seen.add(key);
      links.push({ packageId: offer.package?.packageId ?? null, serviceName, kind, url });
    }
    return links;
  } catch (err) {
    log.debug(`JustWatch lookup failed for TMDB ${type} ${tmdbId}:`, err);
    return [];
  }
}

/** "Disney Plus" / "Disney+" → "disney": loose service-name comparison. */
export function serviceKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/\+/g, "plus")
    .replace(/[^a-z0-9]/g, "")
    .replace(/(plus|store|channel)$/g, "");
}
