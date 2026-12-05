import { useLingui } from "@lingui/react/macro";
import { IconBooks, IconCalendarEvent } from "@tabler/icons-react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { FeedSection } from "@/components/dashboard/feed-section";
import { TitleGrid, TitleGridSectionSkeleton } from "@/components/dashboard/title-grid";
import { UpcomingRow } from "@/components/dashboard/upcoming-item";
import { LibraryToolbar } from "@/components/library/library-toolbar";
import { Skeleton } from "@/components/ui/skeleton";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import type { MediaKind } from "@/lib/discover-kinds";
import { orpc } from "@/lib/orpc/client";
import { formatNumber } from "@mediarium/i18n/format";

function RowsSkeleton() {
  return (
    <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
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

/**
 * A short look at what's coming for what you follow (next episodes, or releases from your list):
 * up to six, soonest first, with "See all" for the full calendar. Hidden when nothing's coming.
 */
export function ComingUpPreview({ kind }: { kind: MediaKind }) {
  const { t } = useLingui();
  const mediaType = kind === "movie" ? "movie" : "tv";
  const { data, isPending } = useQuery(
    orpc.library.upcoming.queryOptions({ input: { days: 90, limit: 50, mediaType } }),
  );
  if (isPending) return <RowsSkeleton />;
  const items = (data?.items ?? [])
    .filter((item) => (kind === "movie" ? true : item.isAnime === (kind === "anime")))
    .slice(0, 6);
  if (items.length === 0) return null;

  return (
    <FeedSection
      title={kind === "movie" ? t`Upcoming releases` : t`Next episodes`}
      icon={<IconCalendarEvent className="text-primary size-5" />}
      seeAllLink="/upcoming"
    >
      <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
        {items.map((item, i) => (
          <UpcomingRow key={`${item.titleId}-${item.date}-${i}`} item={item} />
        ))}
      </div>
    </FeedSection>
  );
}

type LibraryStatus = "in_watchlist" | "watching" | "caught_up" | "completed";
type StatusChip = { id: string; label: string; statuses?: LibraryStatus[] };
type LibrarySort =
  | "title"
  | "added_at"
  | "release_date"
  | "popularity"
  | "user_rating"
  | "vote_average"
  | "last_watched";
type ExtraFilters = {
  genreId?: number;
  ratingMin?: number;
  yearMin?: number;
  yearMax?: number;
  contentRating?: string;
  onMyServices?: boolean;
};

/**
 * Everything of this type in your library, right on the page: search, the same Filters and Sort
 * as the Library page (opened here, not on another page), status buttons and the poster grid
 * (more loads while scrolling).
 */
export function FollowingLibrary({ kind }: { kind: MediaKind }) {
  const { t } = useLingui();
  const chips: StatusChip[] =
    kind === "movie"
      ? [
          { id: "in_watchlist", label: t`On Watchlist`, statuses: ["in_watchlist"] },
          { id: "completed", label: t`Watched`, statuses: ["completed"] },
          { id: "all", label: t`All` },
        ]
      : [
          { id: "all", label: t`All` },
          { id: "watching", label: t`Watching`, statuses: ["watching"] },
          { id: "caught_up", label: t`Caught Up`, statuses: ["caught_up"] },
          { id: "completed", label: t`Completed`, statuses: ["completed"] },
          { id: "in_watchlist", label: t`On Watchlist`, statuses: ["in_watchlist"] },
        ];
  const [chipId, setChipId] = useState(chips[0].id);
  const chip = chips.find((c) => c.id === chipId) ?? chips[0];
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<ExtraFilters>({});
  const [sort, setSort] = useState<{ sortBy: LibrarySort; sortDirection: "asc" | "desc" }>({
    sortBy: "last_watched",
    sortDirection: "desc",
  });
  // Search 300 ms after the last key, not on every letter
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(text.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [text]);

  const { data, isPending, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } =
    useInfiniteQuery(
      orpc.library.list.infiniteOptions({
        input: (page: number) => ({
          page,
          type: kind === "movie" ? "movie" : "tv",
          anime: kind === "movie" ? undefined : kind === "anime",
          statuses: chip.statuses,
          search: search || undefined,
          ...filters,
          sortBy: sort.sortBy,
          sortDirection: sort.sortDirection,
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
    rootMargin: "1500px",
  });
  const items = data?.pages.flatMap((p) => p.items) ?? [];
  const total = data?.pages[0]?.totalResults ?? 0;
  const activeFilterCount = [
    filters.genreId,
    filters.ratingMin,
    filters.yearMin ?? filters.yearMax,
    filters.contentRating,
    filters.onMyServices,
  ].filter((v) => v !== undefined && v !== false).length;

  function changeFilter(key: string, value: unknown) {
    setFilters((prev) => ({
      ...prev,
      [key]: value === "" || value === false ? undefined : value,
    }));
  }

  return (
    <section className="space-y-4 pt-4">
      <h2 className="font-display flex items-center gap-2.5 text-2xl tracking-tight sm:text-[1.75rem]">
        <IconBooks aria-hidden={true} className="text-primary size-6" />
        {t`Your library`}
        {!isPending && (
          <span className="bg-primary/10 text-primary border-primary/25 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums">
            {formatNumber(total)}
          </span>
        )}
      </h2>

      <LibraryToolbar
        search={text}
        onSearchChange={setText}
        searchPlaceholder={t`Search your library…`}
        filters={filters}
        onFilterChange={changeFilter}
        onClearAll={() => {
          setFilters({});
          setText("");
        }}
        sortBy={sort.sortBy}
        sortDirection={sort.sortDirection}
        onSortChange={(sortBy, sortDirection) =>
          setSort({
            sortBy: sortBy as LibrarySort,
            sortDirection: sortDirection === "asc" ? "asc" : "desc",
          })
        }
        totalResults={total}
        activeFilterCount={activeFilterCount}
        hideType={true}
        hideStatus={true}
        hideCount={true}
      />

      <div className="-mx-6 flex [scrollbar-width:none] gap-2 overflow-x-auto px-6 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.id === chip.id}
            onClick={() => setChipId(c.id)}
            className={`h-9 shrink-0 rounded-full border px-3.5 text-sm transition-colors ${
              c.id === chip.id
                ? "border-primary/60 bg-primary/15 text-primary font-semibold"
                : "border-border/60 text-muted-foreground hover:text-foreground hover:border-primary/30"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {isPending ? (
        <TitleGridSectionSkeleton />
      ) : items.length === 0 ? (
        <p className="text-muted-foreground py-10 text-center text-sm">
          {search ? t`Nothing in your library matches “${search}”.` : t`Nothing here yet.`}
        </p>
      ) : (
        <>
          <TitleGrid items={items} />
          <div ref={sentinelRef} />
          {isFetchingNextPage && <TitleGridSectionSkeleton />}
        </>
      )}
    </section>
  );
}
