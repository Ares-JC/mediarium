import { Trans, useLingui } from "@lingui/react/macro";
import {
  IconCheck,
  IconChecks,
  IconChevronDown,
  IconDeviceTvOld,
  IconDots,
  IconListNumbers,
  IconRotate,
} from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import type { Season } from "@sofa/api/schemas";
import { formatShortDate } from "@sofa/i18n/format";

import { LogWatchDialog } from "./log-watch-dialog";
import { SeasonOrderDialog, useCanChangeSeasonOrder } from "./season-order-menu";
import { useTitleContext, useTitleUserInfo } from "./title-context";
import { useTitleActions } from "./use-title-actions";

export function SeasonsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Skeleton className="size-6 rounded" />
        <Skeleton className="h-8 w-36" />
      </div>
      <div className="space-y-2.5">
        {["s1", "s2", "s3"].map((id) => (
          <div key={id} className="border-border/50 bg-card/50 overflow-hidden rounded-2xl border">
            <div className="flex items-center gap-4 p-4">
              <Skeleton className="size-11 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-1.5 w-full max-w-60 rounded-full" />
              </div>
              <Skeleton className="size-5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

type SeasonConfirm = { season: Season; action: "watch" | "unwatch" } | null;

export function TitleSeasons({
  seasons: streamedSeasons,
}: {
  seasons?: Season[];
} = {}) {
  const { t } = useLingui();
  const { seasons, setSeasons, watchingEp } = useTitleContext();

  /** "S1 E3 · Pilot" (or "S1 E3" when unnamed); same messages as the history list. */
  function episodeLabel(season: number, episode: number, name: string | null) {
    return name ? t`S${season} E${episode} · ${name}` : t`S${season} E${episode}`;
  }
  const { episodeWatches, userStatus } = useTitleUserInfo();

  // When seasons are streamed via Suspense, sync them into context
  useEffect(() => {
    if (streamedSeasons && streamedSeasons.length > 0) {
      setSeasons(streamedSeasons);
    }
  }, [streamedSeasons, setSeasons]);

  const watchedSet = useMemo(() => new Set(episodeWatches), [episodeWatches]);
  const { handleWatchEpisode, handleMarkSeason, handleUnmarkSeason, handleMarkAllWatched } =
    useTitleActions();
  const seasonProgress = useMemo(() => {
    const map = new Map<string, number>();
    for (const season of seasons) {
      let count = 0;
      for (const ep of season.episodes) {
        if (watchedSet.has(ep.id)) count++;
      }
      map.set(season.id, count);
    }
    return map;
  }, [seasons, watchedSet]);

  const canChangeOrder = useCanChangeSeasonOrder();
  const [openSeason, setOpenSeason] = useState<string | null>(null);
  const [markAllOpen, setMarkAllOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [confirm, setConfirm] = useState<SeasonConfirm>(null);
  const showMenu = canChangeOrder || userStatus !== "completed";

  const confirmName = confirm
    ? (confirm.season.name ?? t`Season ${confirm.season.seasonNumber}`)
    : "";
  const confirmCount = confirm?.season.episodes.length ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <IconDeviceTvOld aria-hidden={true} className="text-primary size-6 shrink-0" />
          <h2 className="font-display text-2xl tracking-tight sm:text-[1.75rem]">
            <Trans>Seasons</Trans>
          </h2>
          <span className="bg-primary/10 text-primary border-primary/25 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums">
            {seasons.length}
          </span>
        </div>
        {showMenu && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              render={
                <Button variant="outline" size="icon" aria-label={t`More options`}>
                  <IconDots aria-hidden={true} />
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="min-w-64">
              {userStatus !== "completed" && (
                <DropdownMenuItem onClick={() => setMarkAllOpen(true)}>
                  <IconChecks aria-hidden={true} />
                  <Trans>Mark the whole show as watched</Trans>
                </DropdownMenuItem>
              )}
              {canChangeOrder && (
                <DropdownMenuItem onClick={() => setOrderOpen(true)}>
                  <IconListNumbers aria-hidden={true} />
                  <Trans>Group seasons by…</Trans>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {canChangeOrder && <SeasonOrderDialog open={orderOpen} onOpenChange={setOrderOpen} />}

      <AlertDialog open={markAllOpen} onOpenChange={setMarkAllOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              <Trans>Mark all episodes as watched?</Trans>
            </AlertDialogTitle>
            <AlertDialogDescription>
              <Trans>
                This will mark every episode of this show as watched. You can undo this later by
                unmarking individual seasons.
              </Trans>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <Trans>Cancel</Trans>
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                handleMarkAllWatched();
                setMarkAllOpen(false);
              }}
            >
              <Trans>Mark All Watched</Trans>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Marking or unmarking a whole season asks first, so a stray tap can't change it all */}
      <AlertDialog open={confirm != null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.action === "unwatch"
                ? t`Unmark all of ${confirmName}?`
                : t`Mark all of ${confirmName} as watched?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.action === "unwatch"
                ? t`Its ${confirmCount} episodes will show as not watched.`
                : t`Its ${confirmCount} episodes will be marked as watched.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <Trans>Cancel</Trans>
            </AlertDialogCancel>
            <AlertDialogAction
              variant={confirm?.action === "unwatch" ? "destructive" : "default"}
              onClick={() => {
                if (confirm?.action === "unwatch") handleUnmarkSeason(confirm.season);
                else if (confirm) handleMarkSeason(confirm.season);
                setConfirm(null);
              }}
            >
              {confirm?.action === "unwatch" ? t`Unmark season` : t`Mark season watched`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="space-y-2.5">
        {seasons.map((season, index) => {
          const isOpen = openSeason === season.id;
          const watchedCount = seasonProgress.get(season.id) ?? 0;
          const totalCount = season.episodes.length;
          const progressPercent = totalCount > 0 ? (watchedCount / totalCount) * 100 : 0;
          const complete = totalCount > 0 && watchedCount === totalCount;
          // Specials are season 0; others are numbered in the order shown
          const number = season.seasonNumber === 0 ? "SP" : String(index + 1).padStart(2, "0");

          return (
            <div
              key={season.id}
              className={`bg-card/50 overflow-hidden rounded-2xl border transition-colors ${
                isOpen ? "border-primary/40" : "border-border/50"
              }`}
            >
              <div className="flex items-center gap-3 p-3.5 sm:gap-4 sm:p-4">
                <button
                  type="button"
                  onClick={() => setOpenSeason(isOpen ? null : season.id)}
                  aria-expanded={isOpen}
                  className="group/season flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 text-start sm:gap-4"
                >
                  {/* Season number tile: gold with a check once every episode is watched */}
                  <span
                    className={`font-display flex size-11 shrink-0 items-center justify-center rounded-xl border text-lg tabular-nums transition-colors sm:size-12 sm:text-xl ${
                      complete
                        ? "border-primary bg-primary text-primary-foreground shadow-primary/30 shadow-[0_0_18px_-4px]"
                        : "border-primary/30 bg-primary/10 text-primary group-hover/season:border-primary/60"
                    }`}
                  >
                    {complete ? (
                      <IconCheck aria-hidden={true} className="size-6" stroke={3} />
                    ) : (
                      number
                    )}
                  </span>
                  <span className="min-w-0 flex-1 space-y-2">
                    <span className="block text-base leading-snug font-medium sm:text-lg">
                      {season.name ?? t`Season ${season.seasonNumber}`}
                    </span>
                    {totalCount > 0 && (
                      <span className="flex items-center gap-3">
                        <span className="bg-muted h-1.5 max-w-60 flex-1 overflow-hidden rounded-full">
                          <span
                            className="bg-primary block h-full rounded-full transition-[width] duration-500"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </span>
                        <span className="text-muted-foreground shrink-0 font-mono text-sm tabular-nums">
                          {watchedCount}/{totalCount}
                        </span>
                      </span>
                    )}
                  </span>
                  <IconChevronDown
                    aria-hidden={true}
                    className={`text-muted-foreground size-5 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {totalCount > 0 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setConfirm({ season, action: complete ? "unwatch" : "watch" })
                    }
                    aria-label={complete ? t`Unmark season` : t`Mark season watched`}
                    title={complete ? t`Unmark season` : t`Mark season watched`}
                    className={`shrink-0 ${complete ? "text-muted-foreground hover:text-destructive" : "text-primary hover:bg-primary/10 hover:text-primary"}`}
                  >
                    {complete ? (
                      <IconRotate aria-hidden={true} className="size-4.5" />
                    ) : (
                      <IconChecks aria-hidden={true} className="size-5" />
                    )}
                  </Button>
                )}
              </div>

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 300,
                      damping: 30,
                    }}
                    className="border-border/50 overflow-hidden border-t"
                  >
                    {season.episodes.map((ep) => {
                      const isWatched = watchedSet.has(ep.id);
                      const { stillPath } = ep;
                      const epNum = ep.episodeNumber;
                      return (
                        <div key={ep.id} className="border-border/30 border-b last:border-b-0">
                          {/* Mobile: still banner above episode info */}
                          {stillPath && (
                            <div className="bg-muted relative aspect-video w-full overflow-hidden sm:hidden">
                              <img
                                src={stillPath}
                                alt={ep.name ?? ""}
                                width={600}
                                height={338}
                                loading="lazy"
                                decoding="async"
                                className={`h-full w-full object-cover transition-opacity ${isWatched ? "opacity-45" : ""}`}
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                              <EpisodeBadge
                                number={ep.episodeNumber}
                                watched={isWatched}
                                className="absolute start-3 bottom-3 text-sm"
                              />
                            </div>
                          )}
                          <div className="flex gap-3.5 px-4 py-3.5">
                            <button
                              type="button"
                              aria-label={
                                isWatched
                                  ? t`Unmark episode ${epNum}`
                                  : t`Mark episode ${epNum} watched`
                              }
                              onClick={() =>
                                handleWatchEpisode(
                                  ep.id,
                                  season.seasonNumber,
                                  ep.episodeNumber,
                                  isWatched,
                                )
                              }
                              disabled={watchingEp === ep.id}
                              className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border-2 transition-all ${
                                isWatched
                                  ? "border-primary bg-primary text-primary-foreground shadow-primary/30 shadow-[0_0_12px_-3px]"
                                  : "border-muted-foreground/40 bg-muted-foreground/5 hover:border-primary/70 hover:bg-primary/10"
                              }`}
                            >
                              {isWatched && (
                                <motion.div
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  transition={{
                                    type: "spring",
                                    stiffness: 500,
                                    damping: 15,
                                  }}
                                >
                                  <IconCheck className="size-4.5" stroke={3.5} />
                                </motion.div>
                              )}
                            </button>
                            {/* Desktop: thumbnail with the episode number on it */}
                            {stillPath && (
                              <div className="bg-muted relative hidden h-[4.5rem] w-32 shrink-0 overflow-hidden rounded-lg sm:block">
                                <img
                                  src={stillPath}
                                  alt={ep.name ?? ""}
                                  width={300}
                                  height={169}
                                  loading="lazy"
                                  decoding="async"
                                  className={`h-full w-full object-cover ${isWatched ? "opacity-45" : ""}`}
                                />
                                <EpisodeBadge
                                  number={ep.episodeNumber}
                                  watched={isWatched}
                                  className="absolute start-1.5 bottom-1.5 px-2 text-[0.6875rem]"
                                />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className={isWatched ? "text-muted-foreground" : ""}>
                                {/* No still to put it on: show the number before the name */}
                                {!stillPath && (
                                  <EpisodeBadge
                                    number={ep.episodeNumber}
                                    watched={isWatched}
                                    className="me-2 align-middle text-xs"
                                  />
                                )}
                                <span className="font-medium">
                                  {ep.name ?? <Trans>Untitled</Trans>}
                                </span>
                              </p>
                              <p className="text-muted-foreground mt-0.5 text-sm">
                                {ep.airDate ? formatShortDate(ep.airDate) : ""}
                                {ep.airDate && ep.runtimeMinutes ? " · " : ""}
                                {ep.runtimeMinutes ? `${ep.runtimeMinutes}m` : ""}
                              </p>
                              {ep.overview && (
                                <p className="text-muted-foreground/70 mt-1 line-clamp-2 text-sm leading-relaxed">
                                  {ep.overview}
                                </p>
                              )}
                            </div>
                            <LogWatchDialog
                              kind="episode"
                              id={ep.id}
                              episodeLabel={episodeLabel(
                                season.seasonNumber,
                                ep.episodeNumber,
                                ep.name,
                              )}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Episode number as a pill, easy to spot: outlined in the title's colour, and a bright green
 * with a check once the episode is watched (stays bright even when the episode is dimmed).
 */
function EpisodeBadge({
  number,
  watched,
  className = "",
}: {
  number: number;
  watched: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono font-semibold tracking-wide tabular-nums shadow-md backdrop-blur-md ${
        watched
          ? "border-status-completed/70 text-status-completed bg-black/70 shadow-status-completed/20"
          : "border-primary/70 text-foreground bg-black/60"
      } ${className}`}
    >
      {watched && <IconCheck aria-hidden={true} className="size-3.5" stroke={3} />}
      E{String(number).padStart(2, "0")}
    </span>
  );
}
