import { plural } from "@lingui/core/macro";
import { useLingui } from "@lingui/react/macro";
import {
  IconBookmarkFilled,
  IconCircleCheckFilled,
  IconLoader,
  IconPlayerPlayFilled,
  IconPlus,
  IconStarFilled,
} from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type MotionStyle, type MotionValue, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";

import { HoldToConfirmButton } from "@/components/hold-to-confirm-button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useTiltEffect } from "@/hooks/use-tilt-effect";
import { orpc } from "@/lib/orpc/client";
import { invalidateTrackingQueries, patchExploreStatus } from "@/lib/orpc/invalidate";
import { thumbHashToUrl } from "@/lib/thumbhash";

export function TitleCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-[2/3] w-full rounded-2xl" />
      <div className="px-0.5 pt-2.5">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="mt-1.5 h-3 w-1/2" />
      </div>
    </div>
  );
}

type TitleStatus = "in_watchlist" | "watching" | "caught_up" | "completed";

interface TiltStyles {
  imageStyle: MotionStyle;
  glareBackground: MotionValue<string>;
  glareOpacity: MotionValue<number>;
}

interface CardInnerProps {
  title: string;
  type: string;
  posterPath: string | null;
  posterThumbHash?: string | null;
  releaseDate?: string | null;
  voteAverage?: number | null;
  /** Japanese animation: labelled "Anime" instead of "Series"/"Movie". */
  isAnime?: boolean;
  userStatus?: TitleStatus | null;
  episodeProgress?: { watched: number; total: number } | null;
  tiltStyles?: TiltStyles;
}

export interface TitleCardProps extends CardInnerProps {
  id: string;
}

function useStatusConfig() {
  const { t } = useLingui();
  return {
    in_watchlist: {
      icon: IconBookmarkFilled,
      label: t`On Watchlist`,
      badgeClass: "bg-status-watching/90 text-white",
    },
    watching: {
      icon: IconPlayerPlayFilled,
      label: t`Watching`,
      badgeClass: "bg-status-watching/90 text-white",
    },
    caught_up: {
      icon: IconCircleCheckFilled,
      label: t`Caught Up`,
      badgeClass: "bg-status-watching/90 text-white",
    },
    completed: {
      icon: IconCircleCheckFilled,
      label: t`Completed`,
      badgeClass: "bg-status-completed/90 text-white",
    },
  } as const;
}

function QuickAddButton({ id, userStatus }: { id: string; userStatus?: TitleStatus | null }) {
  const { t } = useLingui();
  const statusConfig = useStatusConfig();
  const queryClient = useQueryClient();
  const [optimisticStatus, setOptimisticStatus] = useState<TitleStatus | null>(null);

  const addToWatchlistMutation = useMutation(
    orpc.tracking.updateStatus.mutationOptions({
      onSuccess: () => {
        setOptimisticStatus("in_watchlist");
        patchExploreStatus(queryClient, id, "in_watchlist");
      },
      onError: () => toast.error(t`Failed to update status`),
      onSettled: () => void invalidateTrackingQueries(queryClient),
    }),
  );

  const addedStatus = optimisticStatus ?? userStatus ?? null;
  const isAdded = addedStatus != null;
  const config = addedStatus ? statusConfig[addedStatus] : null;

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (addToWatchlistMutation.isPending || isAdded) return;
    addToWatchlistMutation.mutate({ id, status: "watchlist" });
  }

  if (isAdded && config) {
    const StatusIcon = config.icon;
    return (
      <Tooltip>
        <TooltipTrigger
          className="absolute end-2 top-2 z-10 flex size-8 cursor-default items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm"
          render={<div />}
        >
          <StatusIcon className="size-4" />
        </TooltipTrigger>
        <TooltipContent side="bottom">{config.label}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger
        onClick={handleClick}
        className="absolute end-2 top-2 z-10 flex size-8 items-center justify-center rounded-full bg-black/50 text-white opacity-60 backdrop-blur-sm transition-opacity hover:bg-black/70 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
        render={<button type="button" aria-label={t`Add to Watchlist`} />}
      >
        {!addToWatchlistMutation.isPending && <IconPlus className="size-4" />}
        {addToWatchlistMutation.isPending && <IconLoader className="size-4 animate-spin" />}
      </TooltipTrigger>
      <TooltipContent side="bottom">{t`Add to Watchlist`}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Mark a movie as watched straight from its card. It has to be held down while a ring fills up
 * (like a loading circle) so a stray click never logs a watch by mistake.
 */
function HoldToWatchButton({ id, onWatched }: { id: string; onWatched: () => void }) {
  const { t } = useLingui();
  const queryClient = useQueryClient();

  const watchMutation = useMutation(
    orpc.tracking.watch.mutationOptions({
      onSuccess: () => {
        onWatched();
        patchExploreStatus(queryClient, id, "completed");
        toast.success(t`Marked as watched`);
      },
      onError: () => toast.error(t`Failed to mark as watched`),
      onSettled: () => void invalidateTrackingQueries(queryClient),
    }),
  );

  return (
    <HoldToConfirmButton
      label={t`Hold to mark as watched`}
      pending={watchMutation.isPending}
      onConfirm={() => watchMutation.mutate({ scope: "movie", ids: [id] })}
      className="absolute start-2 top-2 size-8 opacity-60 sm:opacity-0 sm:group-hover:opacity-100"
    />
  );
}

function ProgressBar({ watched, total }: { watched: number; total: number }) {
  const { t } = useLingui();
  const pct = total > 0 ? (watched / total) * 100 : 0;
  return (
    <Tooltip>
      <TooltipTrigger
        className="absolute inset-x-0 bottom-0 z-10 h-1 cursor-default bg-black/40"
        render={<div />}
      >
        <div
          className="from-primary to-highlight h-full rounded-e-full bg-gradient-to-r shadow-[0_0_8px] shadow-primary/70 transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </TooltipTrigger>
      <TooltipContent side="top">
        {t`${watched}/${plural(total, { one: "# episode", other: "# episodes" })}`}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * A poster card, Mediarium style: the poster leads (no box under it), the score sits in a glass
 * chip on its bottom corner, your progress is a glowing line along its bottom edge, and under it
 * just the name and "2026 · Anime". On hover its frame lights up with a glow in the page's color.
 */
function CardInner({
  title,
  type,
  posterPath,
  posterThumbHash,
  releaseDate,
  voteAverage,
  isAnime,
  userStatus,
  episodeProgress,
  tiltStyles,
}: CardInnerProps) {
  const { t } = useLingui();
  const statusConfig = useStatusConfig();
  const typeLabel = isAnime ? t`Anime` : type === "movie" ? t`Movie` : t`Series`;
  const year = releaseDate?.slice(0, 4);
  const placeholderUrl = thumbHashToUrl(posterThumbHash);
  const score = voteAverage != null && voteAverage > 0 ? voteAverage.toFixed(1) : null;

  return (
    <div>
      <div
        // A fine but visible frame; on hover it lights up in the page's color with a soft glow
        // (no lift: rows that scroll sideways would cut the top edge off)
        className="bg-card relative aspect-[2/3] overflow-hidden rounded-2xl transition-shadow duration-300 ease-out group-hover:shadow-[0_14px_34px_-14px] group-hover:shadow-primary/60"
        style={
          placeholderUrl
            ? {
                backgroundImage: `url(${placeholderUrl})`,
                backgroundSize: "cover",
              }
            : undefined
        }
      >
        {posterPath ? (
          <motion.div style={tiltStyles?.imageStyle} className="h-full">
            <img
              src={posterPath}
              alt={title}
              width={300}
              height={450}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </motion.div>
        ) : (
          <div className="from-card via-secondary to-muted relative flex h-full items-center justify-center overflow-hidden bg-gradient-to-br">
            <div className="from-primary/15 absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />
            <p className="font-display text-foreground/70 relative px-3 text-center text-sm leading-snug tracking-tight">
              {title}
            </p>
          </div>
        )}
        {/* A soft shade at the bottom so the score always reads */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        {score && (
          <span className="absolute start-2 bottom-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-xs font-semibold text-white tabular-nums ring-1 ring-white/10 backdrop-blur-md">
            <IconStarFilled aria-hidden={true} className="text-primary size-3" />
            {score}
          </span>
        )}
        {userStatus && (
          <Tooltip>
            <TooltipTrigger
              className="absolute end-2.5 bottom-3 z-10 flex cursor-default items-center"
              render={<div />}
            >
              <span
                className={`block size-2.5 rounded-full ring-2 ring-black/40 ${
                  userStatus === "completed"
                    ? "bg-status-completed shadow-[0_0_8px] shadow-status-completed/80"
                    : "bg-status-watching shadow-[0_0_8px] shadow-status-watching/80"
                }`}
              />
            </TooltipTrigger>
            <TooltipContent>{statusConfig[userStatus].label}</TooltipContent>
          </Tooltip>
        )}
        {tiltStyles && (
          <motion.div
            className="pointer-events-none absolute inset-0 z-[5] rounded-2xl"
            style={{
              background: tiltStyles.glareBackground,
              opacity: tiltStyles.glareOpacity,
            }}
          />
        )}
        {/* The frame, drawn inside the poster over the picture, so a sideways-scrolling row can
            never cut it */}
        <div
          aria-hidden={true}
          className={`pointer-events-none absolute inset-0 z-[6] rounded-2xl ring-[1.5px] ring-inset transition-[box-shadow,ring-color] duration-300 group-hover:ring-2 group-hover:ring-primary/80 ${
            userStatus ? "ring-primary/35" : "ring-white/[0.14]"
          }`}
        />
        {episodeProgress && episodeProgress.watched > 0 && (
          <ProgressBar watched={episodeProgress.watched} total={episodeProgress.total} />
        )}
      </div>

      <div className="px-0.5 pt-2.5">
        <p className="group-hover:text-primary line-clamp-1 text-[0.9375rem] leading-snug font-medium transition-colors">
          {title}
        </p>
        <p className="text-muted-foreground mt-0.5 text-[0.8125rem]">
          {year ? `${year} · ${typeLabel}` : typeLabel}
        </p>
      </div>
    </div>
  );
}

export function TitleCard({
  id,
  type,
  title,
  posterPath,
  posterThumbHash,
  releaseDate,
  voteAverage,
  isAnime,
  userStatus,
  episodeProgress,
}: TitleCardProps) {
  const [watchedNow, setWatchedNow] = useState(false);
  const {
    ref: tiltRef,
    containerStyle,
    imageStyle,
    glareBackground,
    glareOpacity,
    handlers,
  } = useTiltEffect();

  const cardContent = (
    <motion.div ref={tiltRef} style={containerStyle} {...handlers}>
      <CardInner
        title={title}
        type={type}
        posterPath={posterPath}
        posterThumbHash={posterThumbHash}
        releaseDate={releaseDate}
        voteAverage={voteAverage}
        isAnime={isAnime}
        userStatus={userStatus}
        episodeProgress={episodeProgress}
        tiltStyles={{
          imageStyle,
          glareBackground,
          glareOpacity,
        }}
      />
    </motion.div>
  );

  const isWatched = watchedNow || userStatus === "completed";

  return (
    <div className="group relative">
      {type === "movie" && !isWatched && (
        <HoldToWatchButton id={id} onWatched={() => setWatchedNow(true)} />
      )}
      <QuickAddButton id={id} userStatus={watchedNow ? "completed" : userStatus} />
      <Link to="/titles/$id" params={{ id }}>
        {cardContent}
      </Link>
    </div>
  );
}
