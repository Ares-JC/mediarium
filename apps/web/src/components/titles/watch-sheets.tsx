import { useLingui } from "@lingui/react/macro";
import {
  IconBolt,
  IconCalendar,
  IconCalendarEvent,
  IconCalendarMonth,
  IconCalendarWeek,
  IconChevronRight,
  IconMoon,
  IconRotate,
  IconSparkles,
  IconSun,
  IconTrash,
} from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { currentDate } from "@/lib/clock";
import { getErrorMessage } from "@/lib/error-messages";
import { orpc } from "@/lib/orpc/client";
import { invalidateTrackingQueries } from "@/lib/orpc/invalidate";
import { formatDate } from "@mediarium/i18n/format";

/** An episode's quick options: a sheet from the bottom on phones (swipe it down to close). */
function Sheet({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={title}>
      {children}
    </BottomSheet>
  );
}

function SheetOption({
  onClick,
  children,
  destructive = false,
  disabled = false,
}: {
  onClick: () => void;
  children: ReactNode;
  destructive?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex h-14 w-full items-center gap-3.5 rounded-2xl px-4 text-start text-base font-medium transition-[background-color,transform] duration-150 active:scale-[0.985] disabled:opacity-50 ${
        destructive
          ? "text-destructive hover:bg-destructive/10 active:bg-destructive/15"
          : "hover:bg-accent/70 active:bg-accent"
      }`}
    >
      {children}
    </button>
  );
}

/** The day (and time) an option stands for, small on the right. */
function When({ date, time = false }: { date: Date; time?: boolean }) {
  return (
    <span className="text-muted-foreground text-sm tabular-nums">
      {formatDate(
        date,
        time
          ? {
              hour: "numeric",
              minute: "2-digit",
              year: undefined,
              month: undefined,
              day: undefined,
            }
          : { year: undefined, month: "short", day: "numeric" },
      )}
    </span>
  );
}

/** Noon of a day, or now if that's still ahead (the server rejects future dates). */
function atHour(day: Date, hour: number) {
  const date = new Date(day);
  date.setHours(hour, 0, 0, 0);
  const now = new Date();
  return date > now ? now : date;
}

export interface SheetEpisode {
  id: string;
  label: string;
  airDate: string | null;
  /** The latest watch, when it was watched (to move or remove it). */
  lastWatchId?: string | null;
  count?: number;
}

/**
 * When did you watch it? Quick choices (now, today, yesterday, the day it aired, last week,
 * last month) or a date of your own. Moves the latest watch to that date ("change"), or logs a
 * new watch on it ("new").
 */
export function WatchDateSheet({
  episode,
  mode,
  onOpenChange,
  resolveLastWatchId,
}: {
  episode: SheetEpisode | null;
  mode: "change" | "new";
  onOpenChange: (open: boolean) => void;
  /** Asks the server for the latest watch when it isn't known yet (just marked). */
  resolveLastWatchId?: (episodeId: string) => Promise<string | null>;
}) {
  const { t } = useLingui();
  const queryClient = useQueryClient();
  // "Choose a date and time": what's typed so far
  const [custom, setCustom] = useState<{ date: string; time: string } | null>(null);
  const { mutateAsync: deleteWatch } = useMutation(orpc.tracking.deleteWatch.mutationOptions());
  const { mutateAsync: logWatch, isPending } = useMutation(
    orpc.tracking.logWatch.mutationOptions(),
  );

  async function save(date: Date) {
    if (!episode) return;
    try {
      if (mode === "change") {
        const watchId = episode.lastWatchId || (await resolveLastWatchId?.(episode.id)) || null;
        if (watchId) await deleteWatch({ kind: "episode", watchId });
      }
      await logWatch({ kind: "episode", id: episode.id, watchedAt: date.toISOString() });
      toast.success(t`Watch date updated`);
      onOpenChange(false);
      setCustom(null);
    } catch (err) {
      toast.error(getErrorMessage(err, t`Failed to log watch`));
    } finally {
      await invalidateTrackingQueries(queryClient);
    }
  }

  const now = currentDate();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const lastWeek = new Date(now.getTime() - 7 * 86_400_000);
  const lastMonth = new Date(now);
  lastMonth.setMonth(now.getMonth() - 1);
  const aired =
    episode?.airDate && new Date(`${episode.airDate}T20:00:00`) <= now
      ? new Date(`${episode.airDate}T20:00:00`)
      : null;
  // Today in local time (an ISO date would be tomorrow late at night in the Americas)
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate(),
  ).padStart(2, "0")}`;
  const nowTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  return (
    <Sheet
      open={episode != null}
      onOpenChange={(open) => {
        if (!open) setCustom(null);
        onOpenChange(open);
      }}
      title={custom == null ? t`When did you watch it?` : t`Choose a date and time`}
    >
      {custom == null ? (
        <>
          <SheetOption disabled={isPending} onClick={() => void save(new Date())}>
            <IconBolt aria-hidden={true} className="text-primary size-5" />
            <span className="flex-1">{t`Now`}</span>
            <When date={now} time={true} />
          </SheetOption>
          <SheetOption disabled={isPending} onClick={() => void save(atHour(now, 12))}>
            <IconSun aria-hidden={true} className="text-muted-foreground size-5" />
            <span className="flex-1">{t`Today`}</span>
            <When date={now} />
          </SheetOption>
          <SheetOption disabled={isPending} onClick={() => void save(atHour(yesterday, 20))}>
            <IconMoon aria-hidden={true} className="text-muted-foreground size-5" />
            <span className="flex-1">{t`Yesterday`}</span>
            <When date={yesterday} />
          </SheetOption>
          {aired && (
            <SheetOption disabled={isPending} onClick={() => void save(aired)}>
              <IconSparkles aria-hidden={true} className="text-muted-foreground size-5" />
              <span className="flex-1">{t`Release date`}</span>
              <When date={aired} />
            </SheetOption>
          )}
          <SheetOption disabled={isPending} onClick={() => void save(lastWeek)}>
            <IconCalendarWeek aria-hidden={true} className="text-muted-foreground size-5" />
            <span className="flex-1">{t`Last week`}</span>
            <When date={lastWeek} />
          </SheetOption>
          <SheetOption disabled={isPending} onClick={() => void save(lastMonth)}>
            <IconCalendarMonth aria-hidden={true} className="text-muted-foreground size-5" />
            <span className="flex-1">{t`Last month`}</span>
            <When date={lastMonth} />
          </SheetOption>
          <SheetOption
            disabled={isPending}
            onClick={() => setCustom({ date: today, time: nowTime })}
          >
            <IconCalendarEvent aria-hidden={true} className="text-muted-foreground size-5" />
            <span className="flex-1">{t`Choose a date and time`}</span>
            <IconChevronRight aria-hidden={true} className="text-muted-foreground size-4" />
          </SheetOption>
        </>
      ) : (
        <form
          className="space-y-4 px-3 pt-1 pb-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!custom.date) return;
            const picked = new Date(`${custom.date}T${custom.time || "20:00"}:00`);
            // Never in the future (the server rejects it)
            void save(picked > currentDate() ? currentDate() : picked);
          }}
        >
          <div className="grid grid-cols-[1.4fr_1fr] gap-3">
            <label className="space-y-1.5">
              <span className="text-muted-foreground block px-1 text-xs font-medium tracking-wide uppercase">
                {t`Date`}
              </span>
              <Input
                type="date"
                value={custom.date}
                max={today}
                min="1900-01-01"
                onChange={(e) => setCustom({ ...custom, date: e.target.value })}
                className="h-14 rounded-2xl px-4 text-lg font-semibold tabular-nums"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-muted-foreground block px-1 text-xs font-medium tracking-wide uppercase">
                {t`Time`}
              </span>
              <Input
                type="time"
                value={custom.time}
                onChange={(e) => setCustom({ ...custom, time: e.target.value })}
                className="h-14 rounded-2xl px-4 text-lg font-semibold tabular-nums"
              />
            </label>
          </div>
          <div className="flex gap-2.5">
            <Button
              type="button"
              variant="outline"
              className="h-12 flex-1 rounded-2xl text-base"
              onClick={() => setCustom(null)}
            >
              {t`Back`}
            </Button>
            <Button
              type="submit"
              className="h-12 flex-1 rounded-2xl text-base font-semibold"
              disabled={!custom.date || isPending}
            >
              <IconCalendar aria-hidden={true} />
              {t`Save`}
            </Button>
          </div>
        </form>
      )}
    </Sheet>
  );
}

/** An episode already watched: watch it again, change the date, or remove this watch. */
export function EpisodeWatchedSheet({
  episode,
  onOpenChange,
  onRewatch,
  onChangeDate,
  onRemove,
}: {
  episode: SheetEpisode | null;
  onOpenChange: (open: boolean) => void;
  onRewatch: () => void;
  onChangeDate: () => void;
  onRemove: () => void;
}) {
  const { t } = useLingui();
  return (
    <Sheet open={episode != null} onOpenChange={onOpenChange} title={episode?.label ?? ""}>
      <SheetOption onClick={onRewatch}>
        <IconRotate aria-hidden={true} className="text-primary size-5" />
        {t`Watch again`}
      </SheetOption>
      <SheetOption onClick={onChangeDate}>
        <IconCalendar aria-hidden={true} className="text-muted-foreground size-5" />
        {t`Change date`}
      </SheetOption>
      <SheetOption destructive={true} onClick={onRemove}>
        <IconTrash aria-hidden={true} className="size-5" />
        {t`Remove this watch`}
      </SheetOption>
    </Sheet>
  );
}
