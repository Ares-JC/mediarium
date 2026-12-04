import { useLingui } from "@lingui/react/macro";
import {
  IconCheck,
  IconChecks,
  IconLoader,
  IconStack2,
  IconTrophy,
} from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { orpc } from "@/lib/orpc/client";
import { invalidateTrackingQueries, patchExploreStatus } from "@/lib/orpc/invalidate";
import { formatShortDate } from "@mediarium/i18n/format";

import { useTitleContext } from "./title-context";

/**
 * A movie's saga (its TMDB collection): every movie of the series with its watched mark, so the
 * whole saga can be tracked from one place. Null when the movie isn't part of a saga of 2+.
 */
export function useCollection() {
  const { t } = useLingui();
  const { titleId, titleType } = useTitleContext();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<Set<string>>(new Set());
  /** Optimistic watched state while the server catches up. */
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  const { data } = useQuery({
    ...orpc.titles.collection.queryOptions({ input: { id: titleId } }),
    enabled: titleType === "movie",
    staleTime: 10 * 60_000,
    // The movies' watched marks may have changed elsewhere; re-check them when the page opens
    refetchOnMount: "always",
  });

  const settle = {
    onSettled: async () => {
      await invalidateTrackingQueries(queryClient);
      setOverrides({});
    },
  };
  const { mutateAsync: watch } = useMutation(orpc.tracking.watch.mutationOptions(settle));
  const { mutateAsync: unwatch } = useMutation(orpc.tracking.unwatch.mutationOptions(settle));

  if (titleType !== "movie" || !data?.collection || data.items.length < 2) return null;
  const { collection, items, userStatuses } = data;
  const movies = items.filter((item) => item.id);
  const today = new Date().toISOString().slice(0, 10);
  /** Unreleased movies can't be marked watched yet. */
  const isReleased = (date: string | null) => date != null && date <= today;

  const isWatched = (id: string) => overrides[id] ?? userStatuses[id] === "completed";
  // A sequel with an official release date counts toward the total (2/3), but one with no date
  // yet isn't counted at all (2/2). Either way, unreleased movies can't keep the saga from being
  // complete, since they can't be watched yet.
  const released = movies.filter((item) => isReleased(item.releaseDate));
  const scheduled = movies.filter((item) => item.releaseDate && !isReleased(item.releaseDate));
  const watchedCount = released.filter((item) => isWatched(item.id)).length;
  const total = released.length + scheduled.length;
  const upcomingCount = movies.length - released.length;
  /** Every released movie of the saga watched: shown as an achievement in gold. */
  const complete = released.length > 0 && watchedCount === released.length;

  async function toggle(ids: string[], watched: boolean) {
    setPending((prev) => new Set([...prev, ...ids]));
    setOverrides((prev) => ({ ...prev, ...Object.fromEntries(ids.map((id) => [id, watched])) }));
    try {
      await (watched ? watch : unwatch)({ scope: "movie", ids });
      // Explore lists aren't refetched on changes; show (or hide) the watched dot there too
      for (const id of ids) patchExploreStatus(queryClient, id, watched ? "completed" : null);
    } catch {
      setOverrides((prev) => {
        const next = { ...prev };
        for (const id of ids) delete next[id];
        return next;
      });
      toast.error(watched ? t`Failed to mark as watched` : t`Failed to mark as unwatched`);
    } finally {
      setPending((prev) => {
        const next = new Set(prev);
        for (const id of ids) next.delete(id);
        return next;
      });
    }
  }

  const unwatchedIds = movies
    .filter((item) => isReleased(item.releaseDate) && !isWatched(item.id))
    .map((item) => item.id);

  return {
    collection,
    movies,
    released,
    watchedCount,
    total,
    upcomingCount,
    complete,
    unwatchedIds,
    pending,
    isReleased,
    isWatched,
    toggle,
  };
}

export type CollectionState = NonNullable<ReturnType<typeof useCollection>>;

/** "Saga 2/3" for the tab, a gold trophy once it's complete. */
export function CollectionTabLabel({ state }: { state: CollectionState }) {
  const { t } = useLingui();
  return (
    <>
      {state.complete ? (
        <IconTrophy aria-hidden={true} className="size-4 text-amber-300" />
      ) : (
        <IconStack2 aria-hidden={true} className="size-4" />
      )}
      {t`Saga`}
      <span className="font-mono text-xs tabular-nums opacity-75">
        {state.watchedCount}/{state.total}
      </span>
    </>
  );
}

/** The saga tab: a banner with the progress, then every movie in order with its watched mark. */
export function CollectionPanel({ state }: { state: CollectionState }) {
  const { t } = useLingui();
  const { titleId } = useTitleContext();
  const {
    collection,
    movies,
    released,
    watchedCount,
    total,
    upcomingCount,
    complete,
    unwatchedIds,
    pending,
    isReleased,
    isWatched,
    toggle,
  } = state;

  return (
    <section className="border-border/50 bg-card/40 overflow-hidden rounded-2xl border">
      <div className="relative overflow-hidden px-5 pt-8 pb-5 sm:px-7">
        {collection.backdropPath && (
          <img
            src={collection.backdropPath}
            alt=""
            aria-hidden={true}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        )}
        <div className="from-card via-card/80 to-card/30 absolute inset-0 bg-gradient-to-t" />
        <div className="relative space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-2">
              <h2 className="font-display text-2xl leading-tight tracking-tight text-balance sm:text-3xl">
                {collection.name}
              </h2>
              <p className="text-muted-foreground text-base">
                {complete ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-sm font-semibold text-amber-300 shadow-[0_0_20px_-6px] shadow-amber-400/50">
                    <IconTrophy aria-hidden={true} className="size-4" />
                    {t`Collection complete!`}
                  </span>
                ) : (
                  t`${watchedCount} of ${total} movies watched`
                )}
                {upcomingCount > 0 && <span> · {t`${upcomingCount} coming soon`}</span>}
              </p>
            </div>
            {unwatchedIds.length > 1 && (
              <Button variant="outline" onClick={() => toggle(unwatchedIds, true)}>
                <IconChecks aria-hidden={true} className="size-4" />
                {t`Mark all watched`}
              </Button>
            )}
          </div>
          <Progress
            className={`[&_[data-slot=progress-track]]:h-2 [&_[data-slot=progress-track]]:rounded-full ${complete ? "[&_[data-slot=progress-indicator]]:bg-amber-400" : ""}`}
            value={released.length > 0 ? (watchedCount / released.length) * 100 : 0}
          />
        </div>
      </div>

      <ol className="space-y-1.5 px-2 py-3 sm:px-4">
        {movies.map((item, index) => {
          const watched = isWatched(item.id);
          const busy = pending.has(item.id);
          const year = item.releaseDate?.slice(0, 4) ?? "";
          const current = item.id === titleId;
          return (
            <li
              key={item.tmdbId}
              className={`flex items-center gap-4 rounded-xl p-3 transition-colors ${current ? "bg-primary/10 ring-primary/30 ring-1" : "hover:bg-accent/40"}`}
            >
              <span className="text-muted-foreground w-5 shrink-0 text-center font-mono text-sm tabular-nums">
                {index + 1}
              </span>
              <Link
                to="/titles/$id"
                params={{ id: item.id }}
                search={{ tab: "saga" }}
                className="flex min-w-0 flex-1 items-center gap-4"
              >
                <div className="bg-muted aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-lg shadow-lg ring-1 ring-white/10 sm:w-16">
                  {item.posterPath && (
                    <img
                      src={item.posterPath}
                      alt=""
                      width={64}
                      height={96}
                      loading="lazy"
                      decoding="async"
                      className={`h-full w-full object-cover ${watched ? "opacity-60" : ""}`}
                    />
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <p
                    className={`line-clamp-2 text-base leading-snug font-medium ${current ? "text-primary" : ""}`}
                  >
                    {item.title}
                  </p>
                  <p className="text-muted-foreground text-sm">
                    {isReleased(item.releaseDate)
                      ? year
                      : item.releaseDate
                        ? t`Release: ${formatShortDate(item.releaseDate)}`
                        : t`Coming soon`}
                    {current ? ` · ${t`This movie`}` : ""}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                disabled={busy || (!watched && !isReleased(item.releaseDate))}
                onClick={() => toggle([item.id], !watched)}
                aria-label={watched ? t`Mark Unwatched` : t`Mark Watched`}
                title={watched ? t`Mark Unwatched` : t`Mark Watched`}
                className={`flex size-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors disabled:opacity-40 ${
                  watched
                    ? "border-primary bg-primary text-primary-foreground shadow-primary/30 shadow-[0_0_12px_-3px]"
                    : "border-muted-foreground/40 hover:border-primary/70 hover:bg-primary/10"
                }`}
              >
                {busy ? (
                  <IconLoader aria-hidden={true} className="size-4 animate-spin" />
                ) : (
                  <IconCheck aria-hidden={true} className="size-4.5" stroke={3} />
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
