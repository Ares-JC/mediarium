import { useLingui } from "@lingui/react/macro";
import { IconCheck } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

import { findNextEpisode } from "@/lib/next-episode";
import { orpc } from "@/lib/orpc/client";

import { useTitleContext, useTitleUserInfo } from "./title-context";
import { useTitleActions } from "./use-title-actions";
import { type SheetEpisode, WatchDateSheet } from "./watch-sheets";

/** How long the button must be held, like the heart: a stray tap never marks anything. */
const HOLD_MS = 700;

/**
 * Press-and-hold: `onConfirm` runs only after holding for HOLD_MS. Letting go early cancels it
 * (and a short tap shows a hint).
 */
function useHold(onConfirm: () => void, onTooShort: () => void) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function start() {
    if (timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onConfirm();
    }, HOLD_MS);
  }
  function cancel(tooShort: boolean) {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
    if (tooShort) onTooShort();
  }
  const handlers = {
    onPointerDown: (e: ReactPointerEvent) => {
      e.preventDefault();
      start();
    },
    onPointerUp: () => cancel(true),
    onPointerLeave: () => cancel(false),
    onPointerCancel: () => cancel(false),
    onKeyDown: (e: ReactKeyboardEvent) => {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) {
        e.preventDefault();
        start();
      }
    },
    onKeyUp: (e: ReactKeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") cancel(true);
    },
    onContextMenu: (e: ReactMouseEvent) => e.preventDefault(),
  };
  return { holding, handlers };
}

/** The fill that sweeps across the button, left to right, while it's held. */
function HoldFill({ holding }: { holding: boolean }): ReactNode {
  return (
    <span
      aria-hidden={true}
      className="pointer-events-none absolute inset-y-0 start-0 bg-black/20"
      style={{
        width: holding ? "100%" : "0%",
        transition: holding ? `width ${HOLD_MS}ms linear` : "width 150ms ease-out",
      }}
    />
  );
}

/**
 * "Mark S23 E06 watched": the episode you're up to, in the title's actions row. It has to be held
 * down for a moment (a fill sweeps across it), so a stray tap never logs a watch.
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
  const markRef = useRef<() => void>(() => {});
  const hold = useHold(
    () => markRef.current(),
    () => toast(t`Keep holding to mark it watched`, { duration: 2500 }),
  );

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
  // What the hold timer runs when it fires (kept fresh: it fires a moment later)
  useEffect(() => {
    markRef.current = () => {
      if (!next) return;
      const { season, episode } = next;
      const s = season.seasonNumber;
      const e = episode.episodeNumber;
      const label = t`S${s} E${e}`;
      void handleWatchEpisode(episode.id, s, e, false, {
        onChangeDate: () =>
          setDateFor({
            id: episode.id,
            label,
            airDate: episode.airDate ?? null,
            lastWatchId: null,
          }),
      });
    };
  });

  // Caught up (or nothing aired yet): no button, but the date sheet may still be open
  if (!next) return sheet;
  const { season, episode } = next;
  const s = season.seasonNumber;
  const e = episode.episodeNumber;
  const label = t`S${s} E${e}`;
  const busy = watchingEp === episode.id;
  const markLabel = t`Hold to mark ${label} watched`;

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        {...hold.handlers}
        disabled={busy}
        aria-label={markLabel}
        title={markLabel}
        className="bg-primary text-primary-foreground shadow-primary/30 relative flex h-9 touch-none items-center gap-2 overflow-hidden rounded-lg px-3.5 text-sm font-semibold whitespace-nowrap shadow-[0_6px_18px_-8px] transition-[transform,opacity] select-none active:scale-[0.97] disabled:opacity-60"
      >
        <HoldFill holding={hold.holding} />
        <IconCheck aria-hidden={true} className="relative size-4" stroke={3} />
        <span className="relative font-mono tabular-nums">{label}</span>
      </button>

      {floating &&
        createPortal(
          <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-3 sm:hidden">
            <button
              type="button"
              {...hold.handlers}
              disabled={busy}
              aria-label={markLabel}
              className="bg-primary text-primary-foreground shadow-primary/40 animate-in fade-in-0 slide-in-from-bottom-3 pointer-events-auto relative flex h-12 max-w-full touch-none items-center gap-2.5 overflow-hidden rounded-full px-5 shadow-[0_10px_30px_-8px] duration-300 select-none active:scale-[0.97] disabled:opacity-60"
            >
              <HoldFill holding={hold.holding} />
              <IconCheck aria-hidden={true} className="relative size-5 shrink-0" stroke={3} />
              <span className="relative font-mono text-sm font-bold tabular-nums">{label}</span>
              {episode.name && (
                <span className="relative min-w-0 truncate text-sm font-medium opacity-90">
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
