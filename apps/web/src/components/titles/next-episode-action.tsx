import { useLingui } from "@lingui/react/macro";
import { IconCheck } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { findNextEpisode } from "@/lib/next-episode";
import { orpc } from "@/lib/orpc/client";

import { useTitleContext, useTitleUserInfo } from "./title-context";
import { useTitleActions } from "./use-title-actions";
import { type SheetEpisode, WatchDateSheet } from "./watch-sheets";

/**
 * "Mark S23 E06 watched": the episode you're up to, one tap away, in the title's actions row.
 * On phones, once that row scrolls away, the same button floats above the bottom bar.
 * The notice after marking has "Change date".
 */
export function NextEpisodeAction() {
  const { t } = useLingui();
  const { titleId, seasons, watchingEp } = useTitleContext();
  const queryClient = useQueryClient();
  const { episodeWatches } = useTitleUserInfo();
  const { handleWatchEpisode } = useTitleActions();
  // The episode just marked (kept apart: right after marking, "next" moves on to the following one)
  const [dateFor, setDateFor] = useState<SheetEpisode | null>(null);
  const [floating, setFloating] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);

  const next = useMemo(
    () => findNextEpisode(seasons, new Set(episodeWatches)),
    [seasons, episodeWatches],
  );

  // Float the button (phones) once the one in the header has scrolled up out of view
  useEffect(() => {
    const el = anchorRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setFloating(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [next]);

  const sheet = (
    <WatchDateSheet
      episode={dateFor}
      mode="change"
      resolveLastWatchId={async (episodeId) => {
        const info = await queryClient.fetchQuery({
          ...orpc.tracking.userInfo.queryOptions({ input: { id: titleId } }),
          staleTime: 0,
        });
        return info.episodeLog.find((entry) => entry.episodeId === episodeId)?.lastWatchId ?? null;
      }}
      onOpenChange={(open) => !open && setDateFor(null)}
    />
  );
  // Caught up (or nothing aired yet): no button, but the date sheet may still be open
  if (!next) return sheet;
  const { season, episode } = next;
  const s = season.seasonNumber;
  const e = episode.episodeNumber;
  const label = t`S${s} E${e}`;
  const busy = watchingEp === episode.id;
  const mark = () =>
    void handleWatchEpisode(episode.id, s, e, false, {
      onChangeDate: () =>
        setDateFor({ id: episode.id, label, airDate: episode.airDate ?? null, lastWatchId: null }),
    });
  const markLabel = t`Mark ${label} watched`;

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        onClick={mark}
        disabled={busy}
        aria-label={markLabel}
        title={markLabel}
        className="bg-primary text-primary-foreground shadow-primary/30 flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold whitespace-nowrap shadow-[0_6px_18px_-8px] transition-[transform,opacity] active:scale-[0.97] disabled:opacity-60"
      >
        <IconCheck aria-hidden={true} className="size-4" stroke={3} />
        <span className="font-mono tabular-nums">{label}</span>
      </button>

      {floating &&
        createPortal(
          <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-3 sm:hidden">
            <button
              type="button"
              onClick={mark}
              disabled={busy}
              aria-label={markLabel}
              className="bg-primary text-primary-foreground shadow-primary/40 animate-in fade-in-0 slide-in-from-bottom-3 pointer-events-auto flex h-12 max-w-full items-center gap-2.5 rounded-full px-5 shadow-[0_10px_30px_-8px] duration-300 active:scale-[0.97] disabled:opacity-60"
            >
              <IconCheck aria-hidden={true} className="size-5 shrink-0" stroke={3} />
              <span className="font-mono text-sm font-bold tabular-nums">{label}</span>
              {episode.name && (
                <span className="min-w-0 truncate text-sm font-medium opacity-90">
                  · {episode.name}
                </span>
              )}
            </button>
          </div>,
          document.body,
        )}

      {sheet}
    </>
  );
}
