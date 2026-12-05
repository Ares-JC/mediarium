import { useLingui } from "@lingui/react/macro";
import { IconCalendarPlus } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getErrorMessage } from "@/lib/error-messages";
import { orpc } from "@/lib/orpc/client";
import { invalidateTrackingQueries, patchExploreStatus } from "@/lib/orpc/invalidate";

function todayLocal() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * Resolve the picked date/time to a timestamp. Date-only watches land at local noon (matching
 * imported date-only watches), clamped to `now` when noon hasn't happened yet today. Returns
 * null for an invalid or future result.
 */
export function resolveWatchedAt(date: string, time: string, now: Date): Date | null {
  if (time) {
    const picked = new Date(`${date}T${time}:00`);
    if (Number.isNaN(picked.getTime()) || picked > now) return null;
    return picked;
  }
  const noon = new Date(`${date}T12:00:00`);
  if (Number.isNaN(noon.getTime())) return null;
  return noon > now ? now : noon;
}

/**
 * Log a watch of a movie or an episode on a chosen date (and optional time). Both get a calendar
 * icon button: a round one next to the heart for movies, a compact one in an episode row.
 */
export function LogWatchDialog({
  kind,
  id,
  episodeLabel,
}: {
  kind: "movie" | "episode";
  /** Movie title ID or episode ID. */
  id: string;
  /** Short episode name for the dialog and button label (e.g. "S01E03 · Pilot"). */
  episodeLabel?: string;
}) {
  const { t } = useLingui();
  const queryClient = useQueryClient();
  const fieldId = useId();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(todayLocal);
  const [time, setTime] = useState("");

  const { mutate, isPending } = useMutation(
    orpc.tracking.logWatch.mutationOptions({
      onSuccess: async () => {
        toast.success(t`Watch logged`);
        setOpen(false);
        // Explore lists aren't refetched on changes; show the watched dot there right away
        if (kind === "movie") patchExploreStatus(queryClient, id, "completed");
        await invalidateTrackingQueries(queryClient);
      },
      onError: (err) => {
        toast.error(getErrorMessage(err, t`Failed to log watch`));
      },
    }),
  );

  function handleOpenChange(next: boolean) {
    if (next) {
      setDate(todayLocal());
      setTime("");
    }
    setOpen(next);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!date || isPending) return;
    const watchedAt = resolveWatchedAt(date, time, new Date());
    if (!watchedAt) {
      toast.error(t`That time is in the future`);
      return;
    }
    mutate({ kind, id, watchedAt: watchedAt.toISOString() });
  }

  const episodeButtonLabel = episodeLabel
    ? t`Log a watch of ${episodeLabel} on a date…`
    : t`Log a watch on a date…`;

  return (
    <>
      {kind === "movie" ? (
        // A round calendar button next to the heart: logs a watch on a chosen date
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                aria-label={t`Log a watch…`}
                className="border-border/60 text-muted-foreground hover:border-primary/50 hover:text-foreground flex size-9 shrink-0 items-center justify-center rounded-full border transition-[color,border-color,transform] active:scale-90"
                onClick={() => handleOpenChange(true)}
              />
            }
          >
            <IconCalendarPlus aria-hidden={true} className="size-4.5" />
          </TooltipTrigger>
          <TooltipContent>{t`Log a watch…`}</TooltipContent>
        </Tooltip>
      ) : (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={episodeButtonLabel}
                className="text-muted-foreground hover:bg-primary/10 hover:text-primary shrink-0 transition-colors"
                onClick={() => handleOpenChange(true)}
              />
            }
          >
            <IconCalendarPlus aria-hidden={true} className="size-4" />
          </TooltipTrigger>
          <TooltipContent>{t`Log a watch on a date…`}</TooltipContent>
        </Tooltip>
      )}
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <form onSubmit={handleSubmit} className="grid gap-6">
            <DialogHeader>
              <DialogTitle>{t`Log a watch`}</DialogTitle>
              <DialogDescription>
                {kind === "episode" && episodeLabel
                  ? t`Record when you watched ${episodeLabel}.`
                  : t`Record when you watched this.`}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor={`${fieldId}-date`}>{t`Date`}</Label>
                <Input
                  id={`${fieldId}-date`}
                  type="date"
                  required
                  value={date}
                  max={todayLocal()}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11 text-base"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`${fieldId}-time`}>{t`Time (optional)`}</Label>
                <Input
                  id={`${fieldId}-time`}
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="h-11 text-base"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" size="lg" className="px-6" disabled={isPending || !date}>
                {t`Log watch`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
