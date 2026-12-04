import { msg } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import { IconFlame } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Navigate } from "@tanstack/react-router";

import { ContinueWatchingSection } from "@/components/dashboard/continue-watching-section";
import { TopTenSection } from "@/components/dashboard/top-ten-section";
import { ComingSoon } from "@/components/discover/coming-soon";
import { DiscoverPills } from "@/components/discover/discover-pills";
import { MostAnticipatedRow, NewReleasesRow } from "@/components/discover/new-and-upcoming";
import { FilterableTitleRow } from "@/components/explore/filterable-title-row";
import { RouteError } from "@/components/route-error";
import {
  type DiscoverKind,
  isMediaKind,
  type MediaKind,
  parseDiscoverKind,
  useLastDiscoverKind,
} from "@/lib/discover-kinds";
import { ANIME_GENRE_ID } from "@/lib/explore-lists";
import { EXPLORE_STALE_MS } from "@/lib/explore-prefs";
import { orpc } from "@/lib/orpc/client";
import { i18n } from "@mediarium/i18n";

/**
 * Descubrir: one place for everything new and trending, by content type (movies, series,
 * anime, and later books, games, comics and manga). Replaces the old Home and Explore pages.
 */
export const Route = createFileRoute("/_app/discover")({
  validateSearch: (search: Record<string, unknown>): { type?: DiscoverKind } => {
    const type = parseDiscoverKind(search.type);
    return type ? { type } : {};
  },
  head: () => ({ meta: [{ title: `${i18n._(msg`Discover`)} — Mediarium` }] }),
  errorComponent: RouteError,
  component: DiscoverPage,
});

function DiscoverPage() {
  const { type } = Route.useSearch();
  const last = useLastDiscoverKind();
  // No pill in the address: open the last one used
  if (!type) return <Navigate to="/discover" search={{ type: last }} replace />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <h1 className="font-display text-3xl tracking-tight sm:text-4xl">
          <Trans>Discover</Trans>
        </h1>
        <DiscoverPills active={type} />
      </div>
      {isMediaKind(type) ? <MediaDiscover key={type} kind={type} /> : <ComingSoon kind={type} />}
    </div>
  );
}

function MediaDiscover({ kind }: { kind: MediaKind }) {
  return (
    <div className="space-y-10">
      <ContinueWatchingSection kind={kind} />
      <TopTenSection type={kind} />
      <NewReleasesRow kind={kind} />
      <MostAnticipatedRow kind={kind} />
      <PopularByGenre kind={kind} />
    </div>
  );
}

/** Popular titles of the type, with genre chips to narrow them down. */
function PopularByGenre({ kind }: { kind: MediaKind }) {
  const { t } = useLingui();
  const type = kind === "movie" ? "movie" : "tv";
  const popular = useQuery({
    ...orpc.discover.popular.queryOptions({ input: { type } }),
    enabled: kind !== "anime",
  });
  const anime = useQuery({
    ...orpc.discover.browse.queryOptions({
      input: { type: "tv", genreId: ANIME_GENRE_ID, anime: true, sortBy: "popularity.desc" },
    }),
    enabled: kind === "anime",
    staleTime: EXPLORE_STALE_MS,
  });
  const { data: genreData } = useQuery(orpc.discover.genres.queryOptions({ input: { type } }));
  const data = kind === "anime" ? anime.data : popular.data;
  const items = (data?.items ?? []).filter((item) => (kind === "tv" ? !item.isAnime : true));
  if (items.length === 0) return null;
  // Animation is implied for anime; offer the other genres to combine with it
  const genres = (genreData?.genres ?? []).filter((g) => kind !== "anime" || g.id !== ANIME_GENRE_ID);

  return (
    <FilterableTitleRow
      heading={kind === "movie" ? t`Popular movies` : kind === "tv" ? t`Popular series` : t`Popular anime`}
      icon={<IconFlame aria-hidden={true} className="text-primary size-5" />}
      list={kind === "movie" ? "movies" : kind === "tv" ? "tv" : "anime"}
      mediaType={type}
      anime={kind === "anime"}
      excludeAnime={kind === "tv"}
      defaultItems={items.slice(0, 20)}
      genres={genres}
      userStatuses={data?.userStatuses}
      episodeProgress={data?.episodeProgress}
    />
  );
}
