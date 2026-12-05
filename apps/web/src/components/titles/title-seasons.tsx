import { plural } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import {
  IconArrowsSort,
  IconCheck,
  IconChecks,
  IconChevronDown,
  IconDeviceTvOld,
  IconDots,
  IconEye,
  IconEyeOff,
  IconListNumbers,
  IconRotate,
  IconSearch,
} from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom, useSetAtom } from "jotai";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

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
import { commandPaletteOpenAtom, commandPaletteQueryAtom } from "@/lib/atoms/command-palette";
import { revealEpisodeTitlesAtom } from "@/lib/atoms/spoilers";
import { findAiringEpisodes, findNextEpisode } from "@/lib/next-episode";
import { orpc } from "@/lib/orpc/client";
import { invalidateTrackingQueries } from "@/lib/orpc/invalidate";
import type { Season } from "@mediarium/api/schemas";
import { formatShortDate } from "@mediarium/i18n/format";

import { SeasonOrderDialog, useCanChangeSeasonOrder } from "./season-order-menu";
import { useTitleContext, useTitleUserInfo } from "./title-context";
import { useTitleActions } from "./use-title-actions";
import { EpisodeWatchedSheet, type SheetEpisode, WatchDateSheet } from "./watch-sheets";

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

/** Extra season holding episodes an alternative ordering skipped (named by the server). */
const OTHER_EPISODES = "Other episodes";
const ORDER_KEY = "mediarium:season-order";

type SeasonConfirm = { season: Season; action: "watch" | "unwatch" } | null;

export function TitleSeasons({
  seasons: streamedSeasons,
  anime = false,
  focusNext = true,
  layout = "accordion",
}: {
  seasons?: Season[];
  /** Anime are known by their running number (#20), however short. */
  anime?: boolean;
  /** Scroll to the next episode to watch and light it up when the list opens (default on). */
  focusNext?: boolean;
  /**
   * "accordion": every season, each one unfolds. "picker" (the Episodes window): a row of
   * seasons to pick from, and only the chosen season's episodes below.
   */
  layout?: "accordion" | "picker";
} = {}) {
  const picker = layout === "picker";
  const { t } = useLingui();
  const { titleId, seasons, setSeasons, watchingEp } = useTitleContext();
  const queryClient = useQueryClient();

  /** "S1 E3 · Pilot" (or "S1 E3" when unnamed); same messages as the history list. */
  function episodeLabel(season: number, episode: number, name: string | null) {
    return name ? t`S${season} E${episode} · ${name}` : t`S${season} E${episode}`;
  }
  /**
   * Season name in the app's language. Alternative orderings come from TMDB contributors and
   * often use generic English names ("Season 3", "Specials"); those are translated, while real
   * names (story arcs like "East Blue") are kept as they are.
   */
  function seasonName(season: Season) {
    const name = season.name?.trim();
    if (!name) return t`Season ${season.seasonNumber}`;
    // "Season 1", "Season 1 - Romance Dawn", "Season 7: Alabasta"…
    const numbered = /^(?:season|series|part|temporada)\s*(\d+)\s*(?:[-–—:|·]\s*(.+))?$/i.exec(
      name,
    );
    if (numbered) {
      const n = Number(numbered[1]);
      const arc = numbered[2]?.trim();
      return arc ? t`Season ${n} · ${arc}` : t`Season ${n}`;
    }
    if (/^(?:specials?|extras?|ovas?)$/i.test(name)) return t`Specials`;
    if (name === OTHER_EPISODES) return t`Extras (outside the seasons)`;
    return name;
  }
  const { episodeWatches, episodeLog, userStatus } = useTitleUserInfo();
  // How many times, and when, each episode was watched (for "Watched · date" and "3x")
  const logByEpisode = useMemo(
    () => new Map(episodeLog.map((entry) => [entry.episodeId, entry])),
    [episodeLog],
  );
  // The quick sheets: an episode already watched, and "when did you watch it?"
  const [watchedSheetFor, setWatchedSheetFor] = useState<string | null>(null);
  const [dateSheet, setDateSheet] = useState<{ episodeId: string; mode: "change" | "new" } | null>(
    null,
  );
  const { mutateAsync: logWatchNow } = useMutation(orpc.tracking.logWatch.mutationOptions());
  const { mutateAsync: deleteOneWatch } = useMutation(
    orpc.tracking.deleteWatch.mutationOptions(),
  );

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
  const setPaletteOpen = useSetAtom(commandPaletteOpenAtom);
  const setPaletteQuery = useSetAtom(commandPaletteQueryAtom);
  const [openSeason, setOpenSeason] = useState<string | null>(null);
  const [markAllOpen, setMarkAllOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [confirm, setConfirm] = useState<SeasonConfirm>(null);
  const showMenu = canChangeOrder || userStatus !== "completed";
  // Names and synopses of episodes not watched yet stay hidden unless revealed (no spoilers)
  const [reveal, setReveal] = useAtom(revealEpisodeTitlesAtom);
  // Episodes revealed one by one with their own eye (only on this page)
  const [revealedIds, setRevealedIds] = useState<ReadonlySet<string>>(() => new Set());
  const toggleRevealed = (id: string) => {
    const revealing = !revealedIds.has(id);
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    // The synopsis may land below the fold: bring the whole episode into view
    if (revealing) {
      window.setTimeout(() => {
        document
          .getElementById(`episode-${id}`)
          ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }, 60);
    }
  };

  /** The next episode to watch (see findNextEpisode); its season opens on its own. */
  const nextEpisode = useMemo(() => {
    const next = findNextEpisode(seasons, watchedSet);
    return next ? { seasonId: next.season.id, episodeId: next.episode.id } : null;
  }, [seasons, watchedSet]);
  /**
   * Where the list opens: the episode you're up to; caught up, the next one to air (or the latest
   * that aired), so the season you're following is always open.
   */
  const focusTarget = useMemo(() => {
    if (nextEpisode) return nextEpisode;
    const { latest, upcoming } = findAiringEpisodes(seasons);
    const ref = upcoming ?? latest;
    return ref ? { seasonId: ref.season.id, episodeId: ref.episode.id } : null;
  }, [nextEpisode, seasons]);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const autoOpened = useRef(false);
  useEffect(() => {
    if (autoOpened.current || !focusTarget) return;
    autoOpened.current = true;
    setOpenSeason(focusTarget.seasonId);
    if (!focusNext) return;
    setHighlightId(focusTarget.episodeId);
    // Wait for the season to unfold, then bring the episode to the middle of the screen
    // (no cleanup: these run once, and must survive the list re-rendering meanwhile)
    window.setTimeout(() => {
      document
        .getElementById(`episode-${focusTarget.episodeId}`)
        ?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 350);
    window.setTimeout(() => setHighlightId(null), 4000);
  }, [focusTarget, focusNext]);

  // Display order (per browser): first season at the top (specials and extras before season 1),
  // or the newest season at the top. Episodes follow the same direction.
  const [newestFirst, setNewestFirst] = useState(() => {
    try {
      return localStorage.getItem(ORDER_KEY) === "desc";
    } catch {
      return false;
    }
  });
  const toggleOrder = () => {
    setNewestFirst((prev) => {
      try {
        localStorage.setItem(ORDER_KEY, prev ? "asc" : "desc");
      } catch {
        // Not saved; still applies now
      }
      return !prev;
    });
  };
  const seasonNumbers = useMemo(() => {
    const map = new Map<string, string>();
    let n = 0;
    for (const season of seasons) {
      if (season.seasonNumber === 0) map.set(season.id, "SP");
      else if (season.name === OTHER_EPISODES) map.set(season.id, "EX");
      else map.set(season.id, String(++n).padStart(2, "0"));
    }
    return map;
  }, [seasons]);
  /** Running numbers (#1180): always for anime with more than one season, else long shows. */
  const showAbsolute = useMemo(() => {
    const regular = seasons.filter((season) => season.seasonNumber !== 0);
    const total = regular.reduce((sum, season) => sum + season.episodes.length, 0);
    return total >= 50 || (anime && (regular.length > 1 || total > 13));
  }, [seasons, anime]);
  const orderedSeasons = useMemo(() => {
    const rank = (season: Season) =>
      season.seasonNumber === 0 ? -2 : season.name === OTHER_EPISODES ? -1 : 0;
    const ascending = seasons
      .map((season, i) => ({ season, i }))
      .sort((a, b) => rank(a.season) - rank(b.season) || a.i - b.i)
      .map(({ season }) => season);
    return newestFirst ? ascending.reverse() : ascending;
  }, [seasons, newestFirst]);

  // The window shows one season: the one picked, else where you're up to, else the first
  const pickedSeasonId = openSeason ?? focusTarget?.seasonId ?? orderedSeasons[0]?.id ?? null;
  const visibleSeasons = picker
    ? orderedSeasons.filter((season) => season.id === pickedSeasonId)
    : orderedSeasons;
  // Seasons in story order for the picker row (specials and extras first, as in the list)
  const pickerSeasons = newestFirst ? [...orderedSeasons].reverse() : orderedSeasons;
  const chipRefs = useRef(new Map<string, HTMLButtonElement>());
  const chipRowRef = useRef<HTMLDivElement>(null);
  // Bring the chosen season's chip to the middle of the row (T23 on a long show). Done again
  // once the window has finished opening, since its zoom-in animation changes the sizes.
  useEffect(() => {
    if (!picker || !pickedSeasonId) return;
    const center = (smooth: boolean) => {
      const row = chipRowRef.current;
      const chip = chipRefs.current.get(pickedSeasonId);
      if (!row || !chip) return;
      const left = chip.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2;
      row.scrollTo({ left: Math.max(0, left), behavior: smooth ? "smooth" : "auto" });
    };
    center(false);
    const timers = [
      window.setTimeout(() => center(false), 120),
      window.setTimeout(() => center(true), 450),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [picker, pickedSeasonId]);

  const confirmName = confirm
    ? seasonName(confirm.season)
    : "";
  const confirmCount = confirm?.season.episodes.length ?? 0;

  /** Aired episodes of a season not watched yet. */
  function airedLeft(season: Season) {
    const today = new Date().toISOString().slice(0, 10);
    return season.episodes.filter(
      (ep) => !watchedSet.has(ep.id) && ep.airDate != null && ep.airDate <= today,
    ).length;
  }

  /** An episode and its season, by ID (for the sheets). */
  function findEpisode(episodeId: string) {
    for (const season of seasons) {
      const ep = season.episodes.find((e) => e.id === episodeId);
      if (ep) return { season, ep };
    }
    return null;
  }

  function sheetEpisode(episodeId: string | null): SheetEpisode | null {
    if (!episodeId) return null;
    const found = findEpisode(episodeId);
    if (!found) return null;
    const log = logByEpisode.get(episodeId);
    const named = watchedSet.has(episodeId) || reveal || revealedIds.has(episodeId);
    return {
      id: episodeId,
      label: episodeLabel(
        found.season.seasonNumber,
        found.ep.episodeNumber,
        named ? found.ep.name : null,
      ),
      airDate: found.ep.airDate ?? null,
      lastWatchId: log?.lastWatchId || null,
      count: log?.count ?? 0,
    };
  }

  /** The latest watch's ID, fresh from the server (right after marking it may not be known yet). */
  async function latestWatchId(episodeId: string) {
    const info = await queryClient.fetchQuery({
      ...orpc.tracking.userInfo.queryOptions({ input: { id: titleId } }),
      staleTime: 0,
    });
    return info.episodeLog.find((entry) => entry.episodeId === episodeId)?.lastWatchId ?? null;
  }

  async function watchAgain(episodeId: string) {
    setWatchedSheetFor(null);
    try {
      await logWatchNow({ kind: "episode", id: episodeId, watchedAt: new Date().toISOString() });
      toast.success(t`Watched again`, {
        action: {
          label: t`Change date`,
          onClick: () => setDateSheet({ episodeId, mode: "change" }),
        },
        duration: 6000,
      });
    } catch {
      toast.error(t`Failed to mark episode`);
    } finally {
      await invalidateTrackingQueries(queryClient);
    }
  }

  async function removeLatestWatch(episodeId: string) {
    setWatchedSheetFor(null);
    const found = findEpisode(episodeId);
    const log = logByEpisode.get(episodeId);
    if (!found) return;
    // The only watch: the episode goes back to not watched (with the usual undo-safe path)
    if (!log || log.count <= 1 || !log.lastWatchId) {
      void handleWatchEpisode(episodeId, found.season.seasonNumber, found.ep.episodeNumber, true);
      return;
    }
    try {
      await deleteOneWatch({ kind: "episode", watchId: log.lastWatchId });
      toast.success(t`Watch removed`);
    } catch {
      toast.error(t`Failed to unmark episode`);
    } finally {
      await invalidateTrackingQueries(queryClient);
    }
  }

  return (
    <div className="space-y-4">
      <EpisodeWatchedSheet
        episode={sheetEpisode(watchedSheetFor)}
        onOpenChange={(open) => !open && setWatchedSheetFor(null)}
        onRewatch={() => watchedSheetFor && void watchAgain(watchedSheetFor)}
        onChangeDate={() => {
          if (watchedSheetFor) setDateSheet({ episodeId: watchedSheetFor, mode: "change" });
          setWatchedSheetFor(null);
        }}
        onRemove={() => watchedSheetFor && void removeLatestWatch(watchedSheetFor)}
      />
      <WatchDateSheet
        episode={sheetEpisode(dateSheet?.episodeId ?? null)}
        mode={dateSheet?.mode ?? "change"}
        resolveLastWatchId={latestWatchId}
        onOpenChange={(open) => !open && setDateSheet(null)}
      />
      <div
        className={
          picker
            ? "bg-background/95 sticky top-0 z-20 -mx-3 flex items-center gap-2 px-3 py-3 backdrop-blur-md sm:-mx-5 sm:px-5"
            : "flex items-center justify-between gap-3"
        }
      >
        {picker && pickerSeasons.length <= 1 ? (
          // A single season: nothing to pick
          <div className="min-w-0 flex-1" />
        ) : picker ? (
          // A row of seasons to pick from (scrolls sideways when there are many)
          <div
            ref={chipRowRef}
            role="tablist"
            aria-label={t`Seasons`}
            className="relative -my-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {pickerSeasons.map((season) => {
              const selected = season.id === pickedSeasonId;
              const total = season.episodes.length;
              const seen = seasonProgress.get(season.id) ?? 0;
              const done = total > 0 && seen === total;
              const pct = total > 0 ? Math.round((seen / total) * 100) : 0;
              const label = seasonNumbers.get(season.id) ?? "";
              const seasonNo = Number(label);
              return (
                <button
                  key={season.id}
                  ref={(el) => {
                    if (el) chipRefs.current.set(season.id, el);
                    else chipRefs.current.delete(season.id);
                  }}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  title={seasonName(season)}
                  onClick={() => setOpenSeason(season.id)}
                  className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-mono text-sm font-semibold tabular-nums transition-colors ${
                    selected
                      ? "border-primary bg-primary text-primary-foreground shadow-primary/30 shadow-[0_4px_14px_-6px]"
                      : done
                        ? "border-primary/30 text-primary hover:bg-primary/10"
                        : "border-border/60 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  {/^\d+$/.test(label) ? t`S${seasonNo}` : label}
                  {done ? (
                    !selected && <IconCheck aria-hidden={true} className="size-3.5" />
                  ) : pct > 0 ? (
                    // How far into this season you are
                    <span className="text-[0.6875rem] font-medium opacity-75">{pct}%</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-2.5">
            <IconDeviceTvOld aria-hidden={true} className="text-primary size-6 shrink-0" />
            <h2 className="font-display text-2xl tracking-tight sm:text-[1.75rem]">
              <Trans>Seasons</Trans>
            </h2>
            <span className="bg-primary/10 text-primary border-primary/25 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums">
              {seasons.length}
            </span>
          </div>
        )}
        <div className="flex shrink-0 items-center gap-2">
          {/* The window has an eye on each episode; this one (all titles at once) stays out */}
          {!picker && (
          <Button
            variant="outline"
            size="icon"
            onClick={() => setReveal(!reveal)}
            aria-pressed={reveal}
            aria-label={reveal ? t`Hide titles` : t`Reveal titles`}
            title={reveal ? t`Hide titles` : t`Reveal titles`}
            className={reveal ? "text-primary border-primary/40" : ""}
          >
            {reveal ? <IconEyeOff aria-hidden={true} /> : <IconEye aria-hidden={true} />}
          </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            onClick={toggleOrder}
            aria-label={newestFirst ? t`Newest season first` : t`First season first`}
            title={newestFirst ? t`Newest season first` : t`First season first`}
            className={newestFirst ? "text-primary border-primary/40" : ""}
          >
            <IconArrowsSort aria-hidden={true} />
          </Button>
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
        {visibleSeasons.map((season) => {
          const isOpen = picker || openSeason === season.id;
          const watchedCount = seasonProgress.get(season.id) ?? 0;
          const totalCount = season.episodes.length;
          const progressPercent = totalCount > 0 ? (watchedCount / totalCount) * 100 : 0;
          const complete = totalCount > 0 && watchedCount === totalCount;
          // Specials (SP) and extras (EX) get a label instead of a season number
          const number = seasonNumbers.get(season.id) ?? "";

          return (
            <div
              key={season.id}
              className={`bg-card/50 overflow-hidden rounded-2xl border transition-colors ${
                isOpen ? "border-primary/40" : "border-border/50"
              }`}
            >
              {/* Header band: a soft tint of the show's colour, a bit stronger while open, so the
                  season title stands apart from its episodes below */}
              <div
                className={`flex items-center gap-3 p-3.5 transition-colors sm:gap-4 sm:p-4 ${
                  isOpen ? "bg-primary/[0.09]" : "bg-primary/[0.04] hover:bg-primary/[0.07]"
                }`}
              >
                <button
                  type="button"
                  onClick={picker ? undefined : () => setOpenSeason(isOpen ? null : season.id)}
                  aria-expanded={picker ? undefined : isOpen}
                  className={`group/season flex min-w-0 flex-1 items-center gap-3.5 text-start sm:gap-4 ${
                    picker ? "cursor-default" : "cursor-pointer"
                  }`}
                >
                  <SeasonRing number={number} progress={progressPercent} complete={complete} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-base leading-snug font-medium sm:text-lg">
                      {seasonName(season)}
                    </span>
                    {(totalCount > 0 || !!season.tvdbOnly?.length) && (
                      <span
                        className={`mt-0.5 block text-sm ${complete ? "text-primary" : "text-muted-foreground"}`}
                      >
                        {complete
                          ? t`Completed · ${totalCount} episodes`
                          : t`${watchedCount} of ${totalCount} episodes`}
                        {season.tvdbOnly?.length ? (
                          <span className="text-muted-foreground">
                            {" · "}
                            {t`${season.tvdbOnly.length} only on TVDB`}
                          </span>
                        ) : null}
                      </span>
                    )}
                  </span>
                  {!picker && (
                    <IconChevronDown
                      aria-hidden={true}
                      className={`text-muted-foreground size-5 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                    />
                  )}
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

              {/* The window: a clear button to mark every aired episode of this season */}
              {picker && !complete && airedLeft(season) > 0 && (
                <div className="border-border/50 border-t px-3 py-2.5 sm:px-4">
                  <button
                    type="button"
                    onClick={() => setConfirm({ season, action: "watch" })}
                    className="border-primary/30 bg-primary/[0.07] text-primary hover:bg-primary/15 flex h-10 w-full items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors"
                  >
                    <IconChecks aria-hidden={true} className="size-4.5" />
                    {plural(airedLeft(season), {
                      one: "Mark the # aired episode as watched",
                      other: "Mark the # aired episodes as watched",
                    })}
                  </button>
                </div>
              )}

              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={picker ? false : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 300,
                      damping: 30,
                    }}
                    className="border-border/50 overflow-hidden border-t"
                  >
                    {(newestFirst ? [...season.episodes].reverse() : season.episodes).map((ep) => {
                      const isWatched = watchedSet.has(ep.id);
                      const { stillPath } = ep;
                      const epNum = ep.episodeNumber;
                      const log = logByEpisode.get(ep.id);
                      const watchCount = log?.count ?? (isWatched ? 1 : 0);
                      const watchedOn = log?.lastWatchedAt ? formatShortDate(log.lastWatchedAt) : null;
                      const revealedOne = revealedIds.has(ep.id);
                      // The episode you're up to always shows its name (never its synopsis);
                      // the others not watched yet stay hidden unless revealed
                      const isNext = nextEpisode?.episodeId === ep.id;
                      const showName = isWatched || reveal || revealedOne || isNext;
                      const showOverview = isWatched || reveal || revealedOne;
                      const canReveal = !isWatched && !reveal && (!showName || !!ep.overview);
                      const absolute = showAbsolute && ep.absoluteNumber != null ? ep.absoluteNumber : null;
                      const code = `E${String(epNum).padStart(2, "0")}`;
                      const checkLabel = isWatched
                        ? t`Episode ${epNum}: watch again, change the date or remove`
                        : t`Mark episode ${epNum} watched`;
                      const onCheck = () => {
                        if (isWatched) {
                          setWatchedSheetFor(ep.id);
                          return;
                        }
                        void handleWatchEpisode(ep.id, season.seasonNumber, epNum, false, {
                          onChangeDate: () => setDateSheet({ episodeId: ep.id, mode: "change" }),
                        });
                      };
                      return (
                        <div
                          key={ep.id}
                          id={`episode-${ep.id}`}
                          className={`border-border/60 sm:border-border/30 scroll-mt-32 border-b transition-colors duration-700 last:border-b-0 ${
                            highlightId === ep.id ? "bg-primary/15" : ""
                          }`}
                        >
                          <div className="flex items-center gap-3 px-3 py-3 sm:gap-4 sm:px-4">
                            {/* The picture; the spoiler eye sits on its bottom-left corner */}
                            <div className="bg-muted relative h-16 w-28 shrink-0 overflow-hidden rounded-lg sm:h-20 sm:w-36">
                              {stillPath ? (
                                <img
                                  src={stillPath}
                                  alt={showName ? (ep.name ?? "") : ""}
                                  width={300}
                                  height={169}
                                  loading="lazy"
                                  decoding="async"
                                  className={`h-full w-full object-cover ${isWatched ? "opacity-50" : ""}`}
                                />
                              ) : (
                                <span className="text-muted-foreground absolute inset-0 flex items-center justify-center font-mono text-xs font-semibold">
                                  {code}
                                </span>
                              )}
                              {(canReveal || revealedOne) && !isWatched && (
                                <button
                                  type="button"
                                  onClick={() => toggleRevealed(ep.id)}
                                  aria-pressed={revealedOne}
                                  aria-label={
                                    revealedOne
                                      ? t`Hide this episode's title and synopsis`
                                      : t`Show this episode's title and synopsis`
                                  }
                                  title={
                                    revealedOne
                                      ? t`Hide this episode's title and synopsis`
                                      : t`Show this episode's title and synopsis`
                                  }
                                  className={`absolute start-1.5 bottom-1.5 flex size-7 items-center justify-center rounded-full ring-1 backdrop-blur-md transition-colors ${
                                    revealedOne
                                      ? "bg-primary text-primary-foreground ring-primary"
                                      : "bg-black/55 text-white ring-white/15 hover:bg-primary hover:text-primary-foreground"
                                  }`}
                                >
                                  {revealedOne ? (
                                    <IconEyeOff aria-hidden={true} className="size-3.5" />
                                  ) : (
                                    <IconEye aria-hidden={true} className="size-3.5" />
                                  )}
                                </button>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p
                                className={`line-clamp-2 text-sm leading-snug font-medium sm:text-[0.9375rem] ${
                                  isWatched ? "text-muted-foreground" : !showName ? "text-muted-foreground" : ""
                                }`}
                              >
                                {absolute != null ? (
                                  <span className="text-primary me-1.5 font-mono font-semibold tabular-nums">
                                    #{absolute}
                                  </span>
                                ) : (
                                  <span className="me-1 tabular-nums">{epNum}.</span>
                                )}
                                {showName ? (ep.name ?? t`Untitled`) : t`Episode ${epNum}`}
                              </p>
                              <p className="text-muted-foreground mt-0.5 text-xs">
                                {absolute != null && <span className="font-mono">{code}</span>}
                                {absolute != null && (ep.airDate || ep.runtimeMinutes) ? " · " : ""}
                                {ep.airDate ? formatShortDate(ep.airDate) : ""}
                                {ep.airDate && ep.runtimeMinutes ? " · " : ""}
                                {ep.runtimeMinutes ? `${ep.runtimeMinutes} min` : ""}
                              </p>
                              {isWatched && watchedOn && (
                                <p className="text-status-completed mt-0.5 text-xs font-medium">
                                  {t`Watched · ${watchedOn}`}
                                </p>
                              )}
                              {/* Computers only: on phones the list keeps to the titles */}
                              {ep.overview && showOverview && (
                                <p className="text-muted-foreground/70 mt-1 line-clamp-2 hidden text-sm leading-relaxed sm:block">
                                  {ep.overview}
                                </p>
                              )}
                            </div>

                            {/* One big round button: tap to mark watched (then "Change date" in the
                                notice); tapped again: watch again, change the date or remove */}
                            <button
                              type="button"
                              onClick={onCheck}
                              disabled={watchingEp === ep.id}
                              aria-label={checkLabel}
                              title={checkLabel}
                              className={`flex size-11 shrink-0 items-center justify-center rounded-full border-2 font-mono text-sm font-bold transition-all active:scale-90 disabled:opacity-60 ${
                                isWatched
                                  ? "border-status-completed bg-status-completed text-white shadow-status-completed/40 shadow-[0_0_14px_-3px]"
                                  : "border-muted-foreground/40 hover:border-status-completed hover:bg-status-completed/10"
                              }`}
                            >
                              {isWatched &&
                                (watchCount > 1 ? (
                                  `${watchCount}x`
                                ) : (
                                  <motion.span
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ type: "spring", stiffness: 500, damping: 15 }}
                                  >
                                    <IconCheck className="size-5" stroke={3} />
                                  </motion.span>
                                ))}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {/* Specials only TVDB has: listed so you see them all, but TMDB has nothing
                        to log them on. Movies can be found and marked as movies. */}
                    {(season.tvdbOnly ?? []).map((extra) => (
                      <div
                        key={`tvdb-${extra.episodeNumber}`}
                        className="border-border/30 flex items-center gap-3.5 border-b px-4 py-3 opacity-60 last:border-b-0"
                      >
                        <span className="border-border text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-lg border-2 border-dashed" />
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{extra.name ?? t`Untitled`}</span>
                            <span className="rounded-md border border-violet-400/40 bg-violet-400/10 px-1.5 py-px text-[0.6875rem] font-semibold tracking-wide text-violet-300">
                              {t`Only on TVDB`}
                            </span>
                          </p>
                          <p className="text-muted-foreground mt-0.5 text-sm">
                            {extra.airDate ? formatShortDate(extra.airDate) : ""}
                          </p>
                        </div>
                        {extra.name && /\b(movie|film|película|pelicula)\b/i.test(extra.name) && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="shrink-0"
                            onClick={() => {
                              setPaletteQuery(movieSearchText(extra.name ?? ""));
                              setPaletteOpen(true);
                            }}
                          >
                            <IconSearch aria-hidden={true} />
                            {t`Find movie`}
                          </Button>
                        )}
                      </div>
                    ))}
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

/**
 * Season number inside a thin progress ring that fills as you watch. The number always stays;
 * once the season is complete the ring closes in gold, the number glows and a small check sits on
 * the ring.
 */
function SeasonRing({
  number,
  progress,
  complete,
}: {
  number: string;
  progress: number;
  complete: boolean;
}) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  return (
    <span className="relative flex size-12 shrink-0 items-center justify-center">
      <svg viewBox="0 0 48 48" aria-hidden={true} className="absolute inset-0 size-full -rotate-90">
        <circle cx="24" cy="24" r={radius} fill="none" strokeWidth="2.5" className="stroke-muted" />
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.min(100, progress) / 100)}
          className={`stroke-primary transition-[stroke-dashoffset] duration-700 ease-out ${complete ? "drop-shadow-[0_0_4px_var(--color-primary)]" : ""}`}
        />
      </svg>
      <span
        className={`font-display relative text-base tabular-nums transition-colors ${
          complete ? "text-primary" : "text-foreground/80"
        }`}
      >
        {number}
      </span>
      {complete && (
        <span className="bg-primary text-primary-foreground ring-card absolute -end-0.5 -bottom-0.5 flex size-4.5 items-center justify-center rounded-full ring-2">
          <IconCheck aria-hidden={true} className="size-3" stroke={3.5} />
        </span>
      )}
    </span>
  );
}

/** "Naruto Shippūden the Movie: Bonds" → "Naruto Shippūden Bonds", easier to find in search. */
function movieSearchText(name: string) {
  return name
    .replace(/\b(the movie|movie|film|película|pelicula)\b:?/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}
