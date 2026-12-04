import { Trans, useLingui } from "@lingui/react/macro";
import { IconCalendarEvent, IconCompass, IconPlayerPlay } from "@tabler/icons-react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { TitleGrid, TitleGridSectionSkeleton } from "@/components/dashboard/title-grid";
import { UpcomingRow } from "@/components/dashboard/upcoming-item";
import { Skeleton } from "@/components/ui/skeleton";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { type MediaKind, todayIso } from "@/lib/discover-kinds";
import { orpc } from "@/lib/orpc/client";
import { groupByDateBucket } from "@mediarium/i18n/date-buckets";

import { WatchingRow } from "./watching-row";

function RowsSkeleton() {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="bg-card/50 flex items-center gap-4 rounded-2xl p-3">
          <Skeleton className="aspect-video w-32 rounded-xl sm:w-44" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-1.5 w-full rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Empty list: a short line and a way to Descubrir to find something. */
function Empty({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="border-border/60 flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-16 text-center">
      <span className="text-muted-foreground/50 [&_svg]:size-11">{icon}</span>
      <p className="text-muted-foreground max-w-sm text-base">{children}</p>
      <Link
        to="/discover"
        className="text-primary inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
      >
        <IconCompass aria-hidden={true} className="size-4" />
        <Trans>Find something in Discover</Trans>
      </Link>
    </div>
  );
}

/** Series or anime in progress, next episode first in line. */
export function WatchingNow({ kind }: { kind: "tv" | "anime" }) {
  const { data, isPending } = useQuery(orpc.library.continueWatching.queryOptions());
  if (isPending) return <RowsSkeleton />;
  const items = (data?.items ?? []).filter(
    (item) => item.titleType === "tv" && item.isAnime === (kind === "anime"),
  );
  if (items.length === 0) {
    return (
      <Empty icon={<IconPlayerPlay />}>
        {kind === "anime" ? (
          <Trans>You're not watching any anime right now.</Trans>
        ) : (
          <Trans>You're not watching any series right now.</Trans>
        )}
      </Empty>
    );
  }
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {items.map((item, i) => (
        <div
          key={item.title.id}
          className="animate-stagger-item"
          style={{ "--stagger-index": i } as React.CSSProperties}
        >
          <WatchingRow item={item} />
        </div>
      ))}
    </div>
  );
}

/** Movies: the ones left halfway on the media server, then the watchlist (released only). */
export function MoviesToWatch() {
  const { t } = useLingui();
  const resume = useQuery(orpc.library.continueWatching.queryOptions());
  const { data, isPending, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } =
    useInfiniteQuery(
      orpc.library.list.infiniteOptions({
        input: (page: number) => ({
          page,
          type: "movie",
          statuses: ["in_watchlist"],
          sortBy: "added_at",
          sortDirection: "desc",
        }),
        initialPageParam: 1,
        getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
      }),
    );
  const sentinelRef = useInfiniteScroll({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  });

  if (isPending || resume.isPending) return <TitleGridSectionSkeleton />;
  const today = todayIso();
  const halfway = (resume.data?.items ?? []).filter((item) => item.titleType === "movie");
  // Movies not out yet live under "Coming soon"
  const items = (data?.pages.flatMap((p) => p.items) ?? []).filter(
    (item) => item.releaseDate != null && item.releaseDate <= today,
  );

  if (halfway.length === 0 && items.length === 0) {
    return (
      <Empty icon={<IconPlayerPlay />}>
        <Trans>No movies waiting. Add some to your list from Discover.</Trans>
      </Empty>
    );
  }
  return (
    <div className="space-y-8">
      {halfway.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-muted-foreground text-sm font-semibold tracking-wider uppercase">
            {t`Halfway through`}
          </h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {halfway.map((item) => (
              <WatchingRow key={item.title.id} item={item} />
            ))}
          </div>
        </section>
      )}
      {items.length > 0 && (
        <section className="space-y-3">
          {halfway.length > 0 && (
            <h2 className="text-muted-foreground text-sm font-semibold tracking-wider uppercase">
              {t`On your list`}
            </h2>
          )}
          <TitleGrid items={items} />
          <div ref={sentinelRef} />
          {isFetchingNextPage && <TitleGridSectionSkeleton />}
        </section>
      )}
    </div>
  );
}

/**
 * What's coming for what you follow, by day: new episodes (series or anime) or movie releases,
 * for the next 90 days.
 */
export function ComingUp({ kind }: { kind: MediaKind }) {
  const mediaType = kind === "movie" ? "movie" : "tv";
  const { data, isPending, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } =
    useInfiniteQuery(
      orpc.library.upcoming.infiniteOptions({
        input: (cursor: string | undefined) => ({ days: 90, limit: 50, cursor, mediaType }),
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (last) => last.nextCursor ?? undefined,
      }),
    );
  const sentinelRef = useInfiniteScroll({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  });

  if (isPending) return <RowsSkeleton />;
  const items = (data?.pages.flatMap((p) => p.items) ?? []).filter((item) =>
    kind === "movie" ? true : item.isAnime === (kind === "anime"),
  );

  if (items.length === 0) {
    return (
      <>
        <Empty icon={<IconCalendarEvent />}>
          {kind === "movie" ? (
            <Trans>None of the movies on your list come out in the next 90 days.</Trans>
          ) : (
            <Trans>No new episodes in the next 90 days for what you follow.</Trans>
          )}
        </Empty>
        {/* Anime and series share the feed: keep loading pages until one has something */}
        <div ref={sentinelRef} />
      </>
    );
  }

  return (
    <div className="space-y-8">
      {groupByDateBucket(items).map((bucket) => (
        <section key={bucket.key}>
          <div className="mb-3 flex items-center gap-3">
            <h2 className="font-display text-primary/90 shrink-0 text-sm font-medium tracking-wider uppercase">
              {bucket.label}
            </h2>
            <span className="bg-muted text-muted-foreground shrink-0 rounded-full px-2 py-0.5 font-mono text-xs tabular-nums">
              {bucket.items.length}
            </span>
            <span aria-hidden={true} className="bg-border/60 h-px flex-1" />
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {bucket.items.map((item, i) => (
              <UpcomingRow key={`${item.titleId}-${item.date}-${i}`} item={item} />
            ))}
          </div>
        </section>
      ))}
      <div ref={sentinelRef} />
      {isFetchingNextPage && <RowsSkeleton />}
    </div>
  );
}
