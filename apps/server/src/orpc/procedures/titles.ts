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
import { getDisplayStatusesByTitleIds } from "@mediarium/core/tracking";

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

export const episodeOrders = os.titles.episodeOrders
  .use(authed)
  .handler(({ input }) => listEpisodeGroups(input.id));

// Titles are shared by every user, so changing how a show is arranged is admin-only.
export const setEpisodeOrder = os.titles.setEpisodeOrder
  .use(admin)
  .handler(({ input }) => setEpisodeGroup(input.id, input.groupId));
