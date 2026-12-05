import {
  ensurePlatformForTmdbProvider,
  getAvailabilityForTitle,
  replaceAvailabilityTransaction,
} from "@mediarium/db/queries/availability";
import { markEnrichmentChecked } from "@mediarium/db/queries/metadata";
import { getTitleById } from "@mediarium/db/queries/title";
import type { titleAvailability } from "@mediarium/db/schema";
import { createLogger } from "@mediarium/logger";
import { getWatchProviders } from "@mediarium/tmdb/client";
import { tmdbImageUrl } from "@mediarium/tmdb/image";

import { getDirectLinks, serviceKey } from "./justwatch";
import { providerSearchName } from "./providers";
import { getWatchRegion } from "./watch-region";

const log = createLogger("availability");

export async function refreshAvailability(titleId: string) {
  const title = getTitleById(titleId);
  if (!title) return;

  const region = getWatchRegion();
  const data = await getWatchProviders(title.tmdbId, title.type);
  const offers = data.results?.[region];
  const now = new Date();
  const offerTypes = ["flatrate", "rent", "buy", "free", "ads"] as const;

  // Direct links to the title on each service; without them the service's search page is used
  const links = offers
    ? await getDirectLinks(title.tmdbId, title.type, providerSearchName(title), region)
    : [];
  const linkFor = (providerId: number, providerName: string, offerType: string) => {
    const kind = offerType === "rent" || offerType === "buy" ? "purchase" : "stream";
    const sameKind = links.filter((link) => link.kind === kind);
    return (
      sameKind.find((link) => link.packageId === providerId)?.url ??
      sameKind.find(
        (link) =>
          link.packageId == null && serviceKey(link.serviceName) === serviceKey(providerName),
      )?.url ??
      null
    );
  };

  const allOfferRows: (typeof titleAvailability.$inferInsert)[] = [];
  if (offers) {
    for (const offerType of offerTypes) {
      const providers = offers[offerType];
      if (!providers) continue;
      for (const p of providers) {
        const platformId = ensurePlatformForTmdbProvider(
          p.provider_id,
          p.provider_name ?? "",
          p.logo_path ?? null,
        );
        allOfferRows.push({
          titleId,
          platformId,
          offerType,
          region,
          watchUrl: linkFor(p.provider_id, p.provider_name ?? "", offerType),
          lastFetchedAt: now,
        });
      }
    }
  }

  replaceAvailabilityTransaction(titleId, region, allOfferRows);
  markEnrichmentChecked(titleId, "availability", now);

  if (!offers) {
    log.debug(`No ${region} providers for title ${titleId}; cleared cached offers`);
    return;
  }

  const total = offerTypes.reduce((n, t) => n + (offers[t]?.length ?? 0), 0);
  const direct = allOfferRows.filter((row) => row.watchUrl).length;
  log.debug(
    `Refreshed availability for title ${titleId}: ${total} offers (${direct} direct links)`,
  );
}

export function getAvailability(titleId: string) {
  return getAvailabilityForTitle(titleId);
}

// ─── Every country ─────────────────────────────────────────────

type CountryProviders = {
  region: string;
  providers: { name: string; logoPath: string | null; type: "stream" | "free" | "purchase" }[];
};

const COUNTRIES_MAX_AGE_MS = 12 * 60 * 60 * 1000;
const countriesCache = new Map<string, { at: number; regions: CountryProviders[] }>();

/**
 * Where a title can be watched in every country (one TMDB request, kept 12 hours in memory),
 * for the "available in N countries" window. Each service is listed once per country, in its
 * best way: subscription, then free, then buy or rent.
 */
export async function getAvailabilityCountries(
  titleId: string,
  now = Date.now(),
): Promise<{ regions: CountryProviders[] }> {
  const cached = countriesCache.get(titleId);
  if (cached && now - cached.at < COUNTRIES_MAX_AGE_MS) return { regions: cached.regions };

  const title = getTitleById(titleId);
  if (!title) return { regions: [] };
  const data = await getWatchProviders(title.tmdbId, title.type as "movie" | "tv");

  const regions: CountryProviders[] = [];
  for (const [region, offers] of Object.entries(data.results ?? {})) {
    const seen = new Set<number>();
    const providers: CountryProviders["providers"] = [];
    const groups: [CountryProviders["providers"][number]["type"], typeof offers.flatrate][] = [
      ["stream", offers.flatrate],
      ["free", [...(offers.free ?? []), ...(offers.ads ?? [])]],
      ["purchase", [...(offers.rent ?? []), ...(offers.buy ?? [])]],
    ];
    for (const [type, list] of groups) {
      for (const p of list ?? []) {
        if (seen.has(p.provider_id)) continue;
        seen.add(p.provider_id);
        providers.push({
          name: p.provider_name ?? "",
          logoPath: tmdbImageUrl(p.logo_path ?? null, "logos"),
          type,
        });
      }
    }
    if (providers.length > 0) regions.push({ region, providers });
  }
  regions.sort((a, b) => a.region.localeCompare(b.region));
  countriesCache.set(titleId, { at: now, regions });
  return { regions };
}
