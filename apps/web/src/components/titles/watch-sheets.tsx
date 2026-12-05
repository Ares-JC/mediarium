import { useLingui } from "@lingui/react/macro";
import { IconCalendar, IconChevronRight, IconRotate, IconTrash } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getErrorMessage } from "@/lib/error-messages";
import { orpc } from "@/lib/orpc/client";
import { invalidateTrackingQueries } from "@/lib/orpc/invalidate";
import { currentDate } from "@/lib/clock";

/**
 * A sheet that slides up from the bottom on phones (a centered window on computers), the page
 * blurred behind it. Used for an episode's quick options.
 */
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="sheet-mobile gap-0 p-0 max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none max-sm:pb-[env(safe-area-inset-bottom)] sm:max-w-sm"
      >
        <div
          aria-hidden={true}
          className="bg-muted-foreground/30 mx-auto mt-2.5 h-1 w-10 rounded-full sm:hidden"
        />
        <DialogTitle className="px-5 pt-4 pb-2 text-center text-base">{title}</DialogTitle>
        <div className="px-2 pb-3">{children}</div>
      </DialogContent>
    </Dialog>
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
      className={`flex h-12 w-full items-center gap-3 rounded-xl px-3.5 text-start text-[0.9375rem] font-medium transition-colors disabled:opacity-50 ${
        destructive ? "text-destructive hover:bg-destructive/10" : "hover:bg-accent/70"
      }`}
    >
      {children}
    </button>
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
  const [custom, setCustom] = useState<string | null>(null);
  const { mutateAsync: deleteWatch } = useMutation(orpc.tracking.deleteWatch.mutationOptions());
  const { mutateAsync: logWatch, isPending } = useMutation(
    orpc.tracking.logWatch.mutationOptions(),
  );

  async function save(date: Date) {
    if (!episode) return;
    try {
      if (mode === "change") {
        const watchId =
          episode.lastWatchId || (await resolveLastWatchId?.(episode.id)) || null;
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

  return (
    <Sheet
      open={episode != null}
      onOpenChange={(open) => {
        if (!open) setCustom(null);
        onOpenChange(open);
      }}
      title={t`Change watch date`}
    >
      {custom == null ? (
        <>
          <SheetOption disabled={isPending} onClick={() => void save(new Date())}>
            {t`Now`}
          </SheetOption>
          <SheetOption disabled={isPending} onClick={() => void save(atHour(now, 12))}>
            {t`Today`}
          </SheetOption>
          <SheetOption disabled={isPending} onClick={() => void save(atHour(yesterday, 20))}>
            {t`Yesterday`}
          </SheetOption>
          {aired && (
            <SheetOption disabled={isPending} onClick={() => void save(aired)}>
              {t`Release date`}
            </SheetOption>
          )}
          <SheetOption disabled={isPending} onClick={() => void save(lastWeek)}>
            {t`Last week`}
          </SheetOption>
          <SheetOption disabled={isPending} onClick={() => void save(lastMonth)}>
            {t`Last month`}
          </SheetOption>
          <SheetOption disabled={isPending} onClick={() => setCustom(today)}>
            <span className="flex-1">{t`Choose a date`}</span>
            <IconChevronRight aria-hidden={true} className="text-muted-foreground size-4" />
          </SheetOption>
        </>
      ) : (
        <form
          className="space-y-3 px-3 pt-1 pb-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (custom) void save(atHour(new Date(`${custom}T00:00:00`), 20));
          }}
        >
          <Input
            type="date"
            value={custom}
            max={today}
            min="1900-01-01"
            onChange={(e) => setCustom(e.target.value)}
            aria-label={t`Date`}
          />
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setCustom(null)}
            >
              {t`Back`}
            </Button>
            <Button type="submit" className="flex-1" disabled={!custom || isPending}>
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
