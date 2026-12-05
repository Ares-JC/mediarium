import { ORPCError } from "@orpc/server";

import { AppErrorCode } from "@mediarium/api/errors";
import { getTitleCollection } from "@mediarium/core/browse";
import { getRecommendationsForTitle } from "@mediarium/core/discovery";
import {
  backfillEnglishTitle,
  getOrFetchTitle,
  listEpisodeGroups,
  setEpisodeGroup,
} from "@mediarium/core/metadata";
import { getAvailabilityCountries } from "@mediarium/core/availability";
import { getTitleRatings } from "@mediarium/core/ratings";
import { getTitleExtras } from "@mediarium/core/title-extras";
import { getDisplayStatusesByTitleIds } from "@mediarium/core/tracking";
import { tmdbImageUrl } from "@mediarium/tmdb/image";

import { os } from "../context";
import { admin, authed } from "../middleware";

export const get = os.titles.get.use(authed).handler(async ({ input, context }) => {
  const result = await getOrFetchTitle(input.id, context.user.id);
  if (!result)
    throw new ORPCError("NOT_FOUND", {
      message: "Title not found",
      data: { code: AppErrorCode.TITLE_NOT_FOUND },
    });
  // Older titles lack the English title used to split long names, or were saved in English
  // although a translation exists; fixed in the background, ready on the next visit
  backfillEnglishTitle(input.id);
  return result;
});

export const similar = os.titles.similar.use(authed).handler(({ input, context }) => {
  const recs = getRecommendationsForTitle(input.id);
  const userStatuses = getDisplayStatusesByTitleIds(
    context.user.id,
    recs.map((r) => r.id),
  );
  return { recommendations: recs, userStatuses };
});

export const collection = os.titles.collection
  .use(authed)
  .handler(({ input, context }) => getTitleCollection(input.id, context.user.id));

export const extras = os.titles.extras.use(authed).handler(async ({ input }) => {
  const data = await getTitleExtras(input.id);
  return {
    ...data,
    creators: data.creators.map((p) => ({
      ...p,
      profilePath: tmdbImageUrl(p.profilePath, "profiles"),
    })),
    networks: data.networks.map((n) => ({ ...n, logoPath: tmdbImageUrl(n.logoPath, "logos") })),
    companies: data.companies.map((c) => ({ ...c, logoPath: tmdbImageUrl(c.logoPath, "logos") })),
    images: data.images.map((img) => ({
      url: tmdbImageUrl(img.path, "backdrops") ?? "",
      width: img.width,
      height: img.height,
    })),
  };
});

export const episodeOrders = os.titles.episodeOrders
  .use(authed)
  .handler(({ input }) => listEpisodeGroups(input.id));

// Titles are shared by every user, so changing how a show is arranged is admin-only.
export const setEpisodeOrder = os.titles.setEpisodeOrder
  .use(admin)
  .handler(({ input }) => setEpisodeGroup(input.id, input.groupId));

export const ratings = os.titles.ratings
  .use(authed)
  .handler(({ input }) => getTitleRatings(input.id));

export const availabilityCountries = os.titles.availabilityCountries
  .use(authed)
  .handler(({ input }) => getAvailabilityCountries(input.id));
