import { useLingui } from "@lingui/react/macro";
import { IconPlayerPlay } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

import type { ContinueWatchingItemProps } from "@/components/dashboard/continue-watching-card";
import { useQuickWatchEpisode } from "@/components/dashboard/use-quick-watch";
import { HoldToConfirmButton } from "@/components/hold-to-confirm-button";
import { thumbHashToUrl } from "@/lib/thumbhash";

/**
 * A show in progress as a wide row: the next episode's picture, the show, "S01 E02 · Adrift",
 * a progress bar with 1/24, and the hold-to-mark ✓. Tapping opens the show on its episode list,
 * right at the next episode.
 */
export function WatchingRow({ item }: { item: ContinueWatchingItemProps }) {
  const { t } = useLingui();
  const { watchEpisode, watchMovie, pendingId } = useQuickWatchEpisode();
  const isMovie = item.titleType === "movie";
  const next = item.nextEpisode;
  const stillUrl = next?.stillPath ?? item.title.backdropPath;
  const placeholder = thumbHashToUrl(next?.stillThumbHash ?? item.title.backdropThumbHash);
  const playback = item.playback ?? null;
  const progress = playback
    ? (playback.positionSeconds / playback.durationSeconds) * 100
    : item.totalEpisodes > 0
      ? (item.watchedEpisodes / item.totalEpisodes) * 100
      : 0;
  const remaining = playback
    ? Math.max(1, Math.round((playback.durationSeconds - playback.positionSeconds) / 60))
    : 0;
  const quickWatchSeason = next?.seasonNumber ?? 0;
  const quickWatchEpisode = next?.episodeNumber ?? 0;
  const label = next
    ? t`Hold to mark S${quickWatchSeason} E${quickWatchEpisode} as watched`
    : t`Hold to mark as watched`;
  const code = next
    ? `S${String(quickWatchSeason).padStart(2, "0")} E${String(quickWatchEpisode).padStart(2, "0")}`
    : null;

  return (
    <div className="group bg-card/50 hover:bg-card/70 relative flex items-center gap-4 rounded-2xl p-3 ring-1 ring-white/[0.06] transition-colors sm:gap-5">
      <Link
        to="/titles/$id"
        params={{ id: item.title.id }}
        search={isMovie ? {} : { tab: "episodes" }}
        className="flex min-w-0 flex-1 items-center gap-4 sm:gap-5"
      >
        <div
          className="bg-muted relative aspect-video w-32 shrink-0 overflow-hidden rounded-xl sm:w-44"
          style={
            placeholder ? { backgroundImage: `url(${placeholder})`, backgroundSize: "cover" } : {}
          }
        >
          {stillUrl ? (
            <img
              src={stillUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
            />
          ) : (
            <IconPlayerPlay
              aria-hidden={true}
              className="text-muted-foreground/30 absolute inset-0 m-auto size-7"
            />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="truncate text-base font-semibold">{item.title.title}</p>
          <p className="truncate text-sm">
            {code && (
              <span className="text-primary font-mono font-semibold tabular-nums">{code}</span>
            )}
            {next?.name && <span className="text-muted-foreground"> · {next.name}</span>}
            {isMovie && (
              <span className="text-primary font-medium">
                {playback ? t`Resume · ${remaining} min left` : t`Movie`}
              </span>
            )}
          </p>
          <div className="flex items-center gap-2.5">
            <div className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full">
              <div
                className="from-primary to-highlight h-full rounded-full bg-gradient-to-r transition-[width] duration-500"
                style={{ width: `${Math.max(progress, 2)}%` }}
              />
            </div>
            {!isMovie && (
              <span className="text-muted-foreground shrink-0 font-mono text-xs tabular-nums">
                {item.watchedEpisodes}/{item.totalEpisodes}
              </span>
            )}
          </div>
        </div>
      </Link>
      {(next || isMovie) && (
        <HoldToConfirmButton
          label={label}
          pending={pendingId === (next?.id ?? item.title.id)}
          onConfirm={() =>
            next
              ? watchEpisode(next.id, `S${quickWatchSeason} E${quickWatchEpisode}`)
              : watchMovie(item.title.id, item.title.title)
          }
          className="relative size-11 shrink-0 border border-white/10"
        />
      )}
    </div>
  );
}
