import { plural } from "@lingui/core/macro";
import { useLingui } from "@lingui/react/macro";
import { IconCheck, IconMovie } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { thumbHashToUrl } from "@/lib/thumbhash";
import type { UpcomingItem } from "@mediarium/api/schemas";
import { formatLocalDate } from "@mediarium/i18n/date-buckets";

import { useQuickWatchEpisode } from "./use-quick-watch";

const statusColorClass = {
  in_watchlist: "bg-status-watchlist",
  watching: "bg-status-watching",
  caught_up: "bg-status-completed",
  completed: "bg-status-completed",
} as const;

const statusHaloClass = statusColorClass;

function formatShortDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(d);
}

function formatWeekday(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  return new Intl.DateTimeFormat(undefined, { weekday: "short", timeZone: "UTC" })
    .format(d)
    .replace(".", "");
}

function hasAired(date: string): boolean {
  return date <= formatLocalDate(new Date());
}

export function UpcomingRow({ item }: { item: UpcomingItem }) {
  const { t } = useLingui();
  const { watchEpisode, pendingId } = useQuickWatchEpisode();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const showName = item.titleName;

  const quickWatchEpisodeId =
    item.titleType === "tv" && item.episodeId && hasAired(item.date) ? item.episodeId : null;
  const quickWatchSeason = item.seasonNumber ?? 0;
  const quickWatchEpisode = item.episodeNumber ?? 0;
  const quickWatchLabel = t`Mark S${quickWatchSeason} E${quickWatchEpisode} watched`;

  const statusLabels = {
    in_watchlist: t`On Watchlist`,
    watching: t`Watching`,
    caught_up: t`Caught Up`,
    completed: t`Completed`,
  } as const;

  let subtitle: string;
  if (item.titleType === "movie") {
    subtitle = formatShortDate(item.date);
  } else if (item.episodeCount > 1 && item.seasonNumber != null) {
    const seasonNum = item.seasonNumber;
    const epCount = item.episodeCount;
    subtitle = t`S${seasonNum} \u00b7 ${plural(epCount, { one: "# episode", other: "# episodes" })}`;
  } else {
    const episodeLabel =
      item.seasonNumber != null && item.episodeNumber != null
        ? `S${item.seasonNumber}E${item.episodeNumber}`
        : null;
    subtitle = [episodeLabel, item.episodeName].filter(Boolean).join(" \u00b7 ");
  }

  return (
    <div className="relative">
      <Link
        to="/titles/$id"
        params={{ id: item.titleId }}
        search={item.titleType === "tv" ? { tab: "episodes" } : {}}
        className={`group bg-card/40 hover:bg-card/60 hover:shadow-primary/5 hover:ring-primary/25 relative flex items-center gap-5 overflow-hidden rounded-2xl py-3.5 ps-3.5 ring-1 ring-white/[0.06] transition-[background,box-shadow,ring-color] duration-200 hover:shadow-lg ${quickWatchEpisodeId ? "pe-14" : "pe-4"}`}
      >
        {/* The show's backdrop, faded in behind the card */}
        {item.backdropPath && (
          <>
            <img
              src={item.backdropPath}
              alt=""
              aria-hidden={true}
              loading="lazy"
              className="pointer-events-none absolute inset-y-0 end-0 h-full w-2/3 object-cover opacity-25 transition-opacity duration-300 group-hover:opacity-40"
            />
            <div className="from-card via-card/90 pointer-events-none absolute inset-0 bg-gradient-to-r to-transparent rtl:bg-gradient-to-l" />
          </>
        )}
        {/* Poster */}
        <div className="relative z-10 aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-lg shadow-md ring-1 ring-white/[0.08]">
          {item.posterPath ? (
            <img
              src={item.posterPath}
              alt=""
              className="size-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
              loading="lazy"
              {...(item.posterThumbHash
                ? {
                    style: {
                      background: `url(${thumbHashToUrl(item.posterThumbHash)}) center/cover`,
                    },
                  }
                : {})}
            />
          ) : (
            <div className="bg-muted flex size-full items-center justify-center">
              <IconMovie className="text-muted-foreground size-5" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="relative z-10 min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger className="relative flex size-2 shrink-0">
                <span
                  className={`absolute inline-flex size-full rounded-full opacity-40 motion-safe:animate-pulse ${statusHaloClass[item.userStatus]}`}
                />
                <span
                  className={`relative inline-flex size-2 rounded-full ${statusColorClass[item.userStatus]}`}
                />
              </TooltipTrigger>
              <TooltipContent side="top">{statusLabels[item.userStatus]}</TooltipContent>
            </Tooltip>
            <span className="truncate text-base font-medium">{item.titleName}</span>
            {item.isNewSeason && (
              <span className="bg-primary/15 text-primary shrink-0 rounded px-1.5 py-0.5 text-[0.6875rem] font-semibold tracking-wider uppercase">
                {t`New Season`}
              </span>
            )}
          </div>
          <div className="text-muted-foreground mt-1 flex items-center gap-1.5 text-sm">
            {item.titleType === "movie" && <IconMovie className="size-3.5 shrink-0" />}
            <span className="truncate">{subtitle}</span>
          </div>
        </div>

        {/* Right column: date + provider logo */}
        <div className="relative z-10 flex shrink-0 flex-col items-end gap-1.5">
          {/* Date as a small calendar stamp: weekday above, day and month below */}
          <span className="flex flex-col items-end leading-none">
            <span className="text-primary text-[0.6875rem] font-semibold tracking-wider uppercase">
              {formatWeekday(item.date)}
            </span>
            <span className="text-foreground mt-1 text-base font-semibold tabular-nums">
              {formatShortDate(item.date)}
            </span>
          </span>
          {item.streamingProvider && (
            <Tooltip>
              <TooltipTrigger className="shrink-0">
                {item.streamingProvider.logoPath ? (
                  <img
                    src={item.streamingProvider.logoPath}
                    alt={item.streamingProvider.providerName}
                    className="size-8 rounded-lg ring-1 ring-white/[0.06]"
                  />
                ) : (
                  <span className="text-muted-foreground/60 text-[0.6875rem]">
                    {item.streamingProvider.providerName}
                  </span>
                )}
              </TooltipTrigger>
              <TooltipContent side="top">{item.streamingProvider.providerName}</TooltipContent>
            </Tooltip>
          )}
        </div>
      </Link>
      {quickWatchEpisodeId && (
        <>
          {/* Only episodes that already aired can be marked; a confirmation avoids accidental taps */}
          <button
            type="button"
            aria-label={quickWatchLabel}
            title={quickWatchLabel}
            disabled={pendingId === quickWatchEpisodeId}
            onClick={() => setConfirmOpen(true)}
            className="border-primary/40 bg-background/70 text-primary hover:bg-primary hover:text-primary-foreground absolute end-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border backdrop-blur-sm transition-colors disabled:opacity-50"
          >
            <IconCheck aria-hidden={true} className="size-4.5" stroke={2.5} />
          </button>
          <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t`Mark as watched?`}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t`${showName} · S${quickWatchSeason} E${quickWatchEpisode}. It will leave this list.`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t`Cancel`}</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    setConfirmOpen(false);
                    watchEpisode(quickWatchEpisodeId, `S${quickWatchSeason} E${quickWatchEpisode}`);
                  }}
                >
                  {t`Mark watched`}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  );
}
