import { useLingui } from "@lingui/react/macro";
import { IconPlayerPlay } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";

import type { MediaKind } from "@/lib/discover-kinds";
import { orpc } from "@/lib/orpc/client";

import { ContinueWatchingList, ContinueWatchingSectionSkeleton } from "./continue-watching-list";
import { FeedSection } from "./feed-section";

/** What's in progress; with `kind`, only that type (movies, series without anime, or anime). */
export function ContinueWatchingSection({ kind }: { kind?: MediaKind } = {}) {
  const { data, isPending } = useQuery(orpc.library.continueWatching.queryOptions());

  const { t } = useLingui();

  if (isPending) return <ContinueWatchingSectionSkeleton />;

  const items = (data?.items ?? []).filter((item) => {
    if (!kind) return true;
    if (kind === "movie") return item.titleType === "movie";
    if (kind === "anime") return item.titleType === "tv" && item.isAnime;
    return item.titleType === "tv" && !item.isAnime;
  });
  if (items.length === 0) return null;

  return (
    <FeedSection
      title={t`Continue Watching`}
      icon={<IconPlayerPlay className="text-primary size-5" />}
    >
      <ContinueWatchingList items={items} />
    </FeedSection>
  );
}
