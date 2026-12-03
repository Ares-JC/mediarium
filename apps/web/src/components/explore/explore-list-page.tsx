import { useLingui } from "@lingui/react/macro";
import {
  IconArrowLeft,
  IconDeviceTv,
  IconFlame,
  IconLoader,
  IconMovie,
  IconSparkles,
} from "@tabler/icons-react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { TitleGrid } from "@/components/dashboard/title-grid";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { ANIME_GENRE_ID, EXPLORE_LISTS, type ExploreList } from "@/lib/explore-lists";
import {
  EXPLORE_STALE_MS,
  setHideInLibrary,
  uniqueTitles,
  useHideInLibrary,
  withoutLibraryTitles,
} from "@/lib/explore-prefs";
import { orpc } from "@/lib/orpc/client";

type TrendingType = "all" | "movie" | "tv";

interface Page {
  items: {
    id: string;
    type: "movie" | "tv";
    title: string;
    posterPath: string | null;
    posterThumbHash?: string | null;
    releaseDate: string | null;
    firstAirDate: string | null;
    voteAverage: number | null;
    isAnime?: boolean;
  }[];
  userStatuses: Record<string, "in_watchlist" | "watching" | "caught_up" | "completed">;
  episodeProgress: Record<string, { watched: number; total: number }>;
  page: number;
  totalPages: number;
}

const nextPage = (last: { page: number; totalPages: number }) =>
  last.page < last.totalPages ? last.page + 1 : undefined;

/** One list from Explore on its own page, with every result (endless scroll), like Seerr. */
export function ExploreListPage({ list }: { list: ExploreList }) {
  const { t } = useLingui();
  const [trendingType, setTrendingType] = useState<TrendingType>("all");

  const meta: Record<ExploreList, { title: string; description: string; icon: React.ReactNode }> =
    {
      trending: {
        title: t`Trending Today`,
        description: t`What everyone is watching right now.`,
        icon: <IconFlame aria-hidden={true} className="text-primary size-7" />,
      },
      movies: {
        title: t`Popular Movies`,
        description: t`The most popular movies on TMDB.`,
        icon: <IconMovie aria-hidden={true} className="text-primary size-7" />,
      },
      tv: {
        title: t`Popular TV Shows`,
        description: t`The most popular shows on TMDB.`,
        icon: <IconDeviceTv aria-hidden={true} className="text-primary size-7" />,
      },
      anime: {
        title: t`Popular Anime`,
        description: t`The most popular Japanese animated shows.`,
        icon: <IconSparkles aria-hidden={true} className="text-primary size-7" />,
      },
    };
  const tabLabels: Record<ExploreList, string> = {
    trending: t`Trending`,
    movies: t`Movies`,
    tv: t`TV Shows`,
    anime: t`Anime`,
  };

  // One query per kind of list; only the one on screen runs
  const trendingQuery = useInfiniteQuery(
    orpc.discover.trending.infiniteOptions({
      input: (page: number) => ({ type: trendingType, page }),
      initialPageParam: 1,
      getNextPageParam: nextPage,
      enabled: list === "trending",
      staleTime: EXPLORE_STALE_MS,
    }),
  );
  const popularQuery = useInfiniteQuery(
    orpc.discover.popular.infiniteOptions({
      input: (page: number) => ({ type: list === "movies" ? ("movie" as const) : ("tv" as const), page }),
      initialPageParam: 1,
      getNextPageParam: nextPage,
      enabled: list === "movies" || list === "tv",
      staleTime: EXPLORE_STALE_MS,
    }),
  );
  const animeQuery = useInfiniteQuery(
    orpc.discover.browse.infiniteOptions({
      input: (page: number) => ({
        type: "tv" as const,
        genreId: ANIME_GENRE_ID,
        language: "ja",
        sortBy: "popularity.desc" as const,
        page,
      }),
      initialPageParam: 1,
      getNextPageParam: nextPage,
      enabled: list === "anime",
      staleTime: EXPLORE_STALE_MS,
    }),
  );
  const query =
    list === "trending" ? trendingQuery : list === "anime" ? animeQuery : popularQuery;
  const pages: Page[] = (query.data?.pages ?? []) as Page[];
  const { fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError, isPending } = query;

  const sentinelRef = useInfiniteScroll({
    fetchNextPage: () => void fetchNextPage(),
    hasNextPage: !!hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    rootMargin: "1500px",
  });

  const hideInLibrary = useHideInLibrary();
  const items = useMemo(() => {
    const statuses = Object.assign({}, ...pages.map((p) => p.userStatuses)) as Page["userStatuses"];
    const progress = Object.assign({}, ...pages.map((p) => p.episodeProgress)) as Page["episodeProgress"];
    return uniqueTitles(pages.flatMap((p) => p.items)).map((item) =>
      Object.assign({}, item, {
        userStatus: statuses[item.id] ?? null,
        episodeProgress: progress[item.id] ?? null,
      }),
    );
  }, [pages]);
  const visibleItems = withoutLibraryTitles(items, hideInLibrary, (item) => item.userStatus);

  const { title, description, icon } = meta[list];

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Link
          to="/explore"
          search={{}}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
        >
          <IconArrowLeft aria-hidden={true} className="size-4" />
          {t`Explore`}
        </Link>
        <div className="flex items-center gap-3">
          {icon}
          <div>
            <h1 className="font-display text-3xl tracking-tight sm:text-4xl">{title}</h1>
            <p className="text-muted-foreground mt-1 text-base">{description}</p>
          </div>
        </div>

        {/* Jump between the lists */}
        <nav className="flex flex-wrap gap-2" aria-label={t`Lists`}>
          {EXPLORE_LISTS.map((other) => (
            <Link
              key={other}
              to="/explore"
              search={{ list: other }}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                other === list
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {tabLabels[other]}
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {list === "trending" ? (
            <ToggleGroup
              value={[trendingType]}
              onValueChange={(values) =>
                setTrendingType(
                  (values.find((v) => v !== trendingType) as TrendingType | undefined) ??
                    trendingType,
                )
              }
              variant="outline"
              size="sm"
            >
              <ToggleGroupItem value="all">{t`All`}</ToggleGroupItem>
              <ToggleGroupItem value="movie">{t`Movies`}</ToggleGroupItem>
              <ToggleGroupItem value="tv">{t`TV Shows`}</ToggleGroupItem>
            </ToggleGroup>
          ) : (
            <span />
          )}
          <label className="flex w-fit cursor-pointer items-center gap-2">
            <Switch
              size="sm"
              checked={hideInLibrary}
              onCheckedChange={(checked) => setHideInLibrary(checked)}
            />
            <span className="text-muted-foreground text-sm">{t`Hide titles in my library`}</span>
          </label>
        </div>
      </div>

      {isPending ? (
        <div className="flex items-center justify-center py-16">
          <IconLoader className="text-muted-foreground size-6 animate-spin" />
        </div>
      ) : visibleItems.length === 0 ? (
        <p className="text-muted-foreground py-16 text-center text-sm">{t`No titles found.`}</p>
      ) : (
        <>
          <TitleGrid items={visibleItems} />
          <div ref={sentinelRef} />
          {isFetchingNextPage && (
            <div className="flex items-center justify-center py-4">
              <IconLoader className="text-muted-foreground size-5 animate-spin" />
            </div>
          )}
          {!isFetchingNextPage && isFetchNextPageError && (
            <div className="flex flex-col items-center gap-2 py-6">
              <p className="text-muted-foreground text-sm">{t`Couldn't load more`}</p>
              <Button variant="outline" size="sm" onClick={() => void fetchNextPage()}>
                {t`Try again`}
              </Button>
            </div>
          )}
          {!isFetchingNextPage && !isFetchNextPageError && !hasNextPage && (
            <p className="text-muted-foreground py-6 text-center text-sm">
              {t`That's the whole list.`}
            </p>
          )}
        </>
      )}
    </div>
  );
}
