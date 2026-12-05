import { plural } from "@lingui/core/macro";
import { useLingui } from "@lingui/react/macro";
import { IconPlayerPlay } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

import { HoldToConfirmButton } from "@/components/hold-to-confirm-button";
import { thumbHashToUrl } from "@/lib/thumbhash";

import { useQuickWatchEpisode } from "./use-quick-watch";

export interface ContinueWatchingItemProps {
  title: {
    id: string;
    title: string;
    backdropPath: string | null;
    backdropThumbHash?: string | null;
  };
  nextEpisode: {
    id: string;
    seasonNumber: number;
    episodeNumber: number;
    name: string | null;
    stillPath: string | null;
    stillThumbHash?: string | null;
  } | null;
  totalEpisodes: number;
  watchedEpisodes: number;
  titleType?: "movie" | "tv";
  /** Where playback stopped on the media server (half-watched movie or episode). */
  playback?: { positionSeconds: number; durationSeconds: number } | null;
}

function minutesLeft(playback: { positionSeconds: number; durationSeconds: number }) {
  return Math.max(1, Math.round((playback.durationSeconds - playback.positionSeconds) / 60));
}

export function ContinueWatchingCard({ item }: { item: ContinueWatchingItemProps }) {
  const { t } = useLingui();
  const { watchEpisode, watchMovie, pendingId } = useQuickWatchEpisode();
  const stillUrl = item.nextEpisode?.stillPath ?? item.title.backdropPath ?? null;
  const playback = item.playback ?? null;
  const isMovie = item.titleType === "movie";
  const progress = playback
    ? (playback.positionSeconds / playback.durationSeconds) * 100
    : item.totalEpisodes > 0
      ? (item.watchedEpisodes / item.totalEpisodes) * 100
      : 0;
  const remaining = playback ? minutesLeft(playback) : 0;
  const watchedEpisodes = item.watchedEpisodes;
  const totalEpisodes = item.totalEpisodes;

  const nextEpisode = item.nextEpisode;
  const quickWatchSeason = nextEpisode?.seasonNumber;
  const quickWatchEpisode = nextEpisode?.episodeNumber;
  // Hold-to-confirm, like the movie cards: a tap alone never marks anything
  const quickWatchLabel = nextEpisode
    ? t`Hold to mark S${quickWatchSeason} E${quickWatchEpisode} as watched`
    : isMovie
      ? t`Hold to mark as watched`
      : null;

  // Overall progress in the ring (episodes), or how far into the movie
  const seriesProgress = isMovie
    ? progress
    : totalEpisodes > 0
      ? (watchedEpisodes / totalEpisodes) * 100
      : 0;
  const ringRadius = 17;
  const ringLength = 2 * Math.PI * ringRadius;
  const percent = Math.round(seriesProgress);

  return (
    <div className="relative w-72 shrink-0 sm:w-80">
      {/* Cinematic: all picture, the details over it, a progress ring with ▶ at the corner */}
      <Link
        to="/titles/$id"
        params={{ id: item.title.id }}
        search={isMovie ? {} : { tab: "episodes" }}
        className="group bg-muted relative block aspect-[16/10] w-full overflow-hidden rounded-2xl ring-[1.5px] ring-white/10 transition-[box-shadow,ring-color] duration-300 hover:shadow-[0_16px_36px_-14px] hover:shadow-primary/50 hover:ring-primary/60"
        style={(() => {
          const hash = item.nextEpisode?.stillThumbHash ?? item.title.backdropThumbHash;
          const url = thumbHashToUrl(hash);
          return url ? { backgroundImage: `url(${url})`, backgroundSize: "cover" } : undefined;
        })()}
      >
        {stillUrl ? (
          <img
            src={stillUrl}
            alt={item.nextEpisode?.name ?? item.title.title}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
          />
        ) : (
          <div className="from-card via-secondary to-muted absolute inset-0 flex items-center justify-center bg-gradient-to-br">
            <IconPlayerPlay aria-hidden={true} className="text-muted-foreground/30 size-8" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/10" />

        {/* What's next, in a glass chip */}
        <span className="absolute start-2.5 top-2.5 inline-flex max-w-[70%] items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[0.6875rem] font-semibold tracking-wider text-white uppercase ring-1 ring-white/10 backdrop-blur-md">
          <span className="bg-primary inline-block size-1.5 shrink-0 rounded-full motion-safe:animate-pulse" />
          <span className="truncate">
            {playback ? t`Resume · ${remaining} min left` : isMovie ? t`Movie` : t`Up next`}
          </span>
        </span>

        <div className="absolute inset-x-3.5 bottom-3 flex items-end gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-display truncate text-lg leading-tight text-white drop-shadow">
              {item.title.title}
            </p>
            {item.nextEpisode && (
              <p className="mt-0.5 truncate text-sm text-white/80">
                <span className="text-primary font-mono text-xs font-semibold [word-spacing:-0.25em]">
                  S{item.nextEpisode.seasonNumber} E{item.nextEpisode.episodeNumber}
                </span>
                {item.nextEpisode.name ? ` · ${item.nextEpisode.name}` : ""}
              </p>
            )}
            {!isMovie && totalEpisodes > 0 && (
              <p className="mt-0.5 text-xs text-white/55">
                {t`${watchedEpisodes}/${plural(totalEpisodes, { one: "# episode", other: "# episodes" })}`}
              </p>
            )}
          </div>
          {/* Progress ring with ▶: fills with what you've watched, lights up on hover */}
          <span
            className="relative flex size-11 shrink-0 items-center justify-center"
            title={`${percent}%`}
          >
            <svg
              aria-hidden={true}
              viewBox="0 0 40 40"
              className="absolute inset-0 size-full -rotate-90"
            >
              <circle
                cx="20"
                cy="20"
                r={ringRadius}
                fill="rgb(0 0 0 / 0.45)"
                stroke="rgb(255 255 255 / 0.15)"
                strokeWidth="3"
              />
              <circle
                cx="20"
                cy="20"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                className="text-primary drop-shadow-[0_0_4px_currentColor] transition-[stroke-dashoffset] duration-700"
                strokeDasharray={ringLength}
                strokeDashoffset={ringLength * (1 - Math.min(100, seriesProgress) / 100)}
              />
            </svg>
            <span className="group-hover:bg-primary group-hover:text-primary-foreground relative flex size-7 items-center justify-center rounded-full text-white transition-colors">
              <IconPlayerPlay aria-hidden={true} className="size-3.5 fill-current" />
            </span>
          </span>
        </div>

        {/* Half-watched on the media server: how far in, along the bottom edge */}
        {playback && progress > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/40">
            <div
              className="from-primary to-highlight h-full rounded-e-full bg-gradient-to-r shadow-[0_0_8px] shadow-primary/70"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </Link>
      {quickWatchLabel && (nextEpisode || isMovie) && (
        <HoldToConfirmButton
          label={quickWatchLabel}
          pending={pendingId === (nextEpisode?.id ?? item.title.id)}
          onConfirm={() =>
            nextEpisode
              ? watchEpisode(
                  nextEpisode.id,
                  `S${nextEpisode.seasonNumber} E${nextEpisode.episodeNumber}`,
                )
              : watchMovie(item.title.id, item.title.title)
          }
          className="absolute end-2 top-2 size-9"
        />
      )}
    </div>
  );
}
