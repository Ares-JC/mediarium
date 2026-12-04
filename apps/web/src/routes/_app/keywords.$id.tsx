import { msg } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import { IconHash } from "@tabler/icons-react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";

import { TitleGrid, TitleGridSectionSkeleton } from "@/components/dashboard/title-grid";
import { RouteError } from "@/components/route-error";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { orpc } from "@/lib/orpc/client";
import { i18n } from "@mediarium/i18n";

/**
 * Titles that share a TMDB keyword (#elves, #heist…), opened from a title's Overview tab. Movies
 * or series, most popular first; more load while scrolling.
 */
export const Route = createFileRoute("/_app/keywords/$id")({
  validateSearch: (search: Record<string, unknown>): { name?: string; type?: "movie" | "tv" } => ({
    ...(typeof search.name === "string" && search.name ? { name: search.name.slice(0, 80) } : {}),
    ...(search.type === "movie" || search.type === "tv" ? { type: search.type } : {}),
  }),
  head: () => ({ meta: [{ title: `${i18n._(msg`Keyword`)} — Mediarium` }] }),
  errorComponent: RouteError,
  component: KeywordPage,
});

function KeywordPage() {
  const { t } = useLingui();
  const { id } = Route.useParams();
  const { name, type = "movie" } = Route.useSearch();
  const keywordId = Number(id);

  const { data, isPending, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } =
    useInfiniteQuery(
      orpc.discover.browse.infiniteOptions({
        input: (page: number) => ({ type, keywordId, sortBy: "popularity.desc", page }),
        initialPageParam: 1,
        getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
        enabled: Number.isInteger(keywordId),
      }),
    );
  const sentinelRef = useInfiniteScroll({
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    rootMargin: "1500px",
  });

  const items = useMemo(() => {
    const pages = data?.pages ?? [];
    const statuses = Object.assign({}, ...pages.map((p) => p.userStatuses)) as Record<
      string,
      "in_watchlist" | "watching" | "caught_up" | "completed"
    >;
    const seen = new Set<string>();
    return pages
      .flatMap((p) => p.items)
      .filter((item) => !seen.has(item.id) && seen.add(item.id))
      .map((item) => ({ ...item, userStatus: statuses[item.id] ?? null }));
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display flex items-center gap-2 text-3xl tracking-tight sm:text-4xl">
          <IconHash aria-hidden={true} className="text-primary size-8" />
          {name ?? t`Keyword`}
        </h1>
        <div className="border-border/60 bg-card/70 flex gap-1 rounded-xl border p-1">
          {(["movie", "tv"] as const).map((value) => (
            <Link
              key={value}
              to="/keywords/$id"
              params={{ id }}
              search={{ name, type: value }}
              replace={true}
              className={`flex h-9 items-center rounded-lg px-4 text-sm font-semibold transition-colors ${
                value === type
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {value === "movie" ? t`Movies` : t`Shows`}
            </Link>
          ))}
        </div>
      </div>

      {isPending ? (
        <TitleGridSectionSkeleton />
      ) : items.length === 0 ? (
        <p className="text-muted-foreground py-16 text-center">
          <Trans>No titles with this keyword yet.</Trans>
        </p>
      ) : (
        <>
          <TitleGrid items={items} />
          <div ref={sentinelRef} />
          {isFetchingNextPage && <TitleGridSectionSkeleton />}
        </>
      )}
    </div>
  );
}
