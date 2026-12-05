import { plural } from "@lingui/core/macro";
import { useLingui } from "@lingui/react/macro";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";

import { orpc } from "@/lib/orpc/client";
import { invalidateTrackingQueries, patchExploreStatus } from "@/lib/orpc/invalidate";
import type { Season } from "@mediarium/api/schemas";

import { useTitleContext } from "./title-context";

type UserInfo = {
  status: "in_watchlist" | "watching" | "caught_up" | "completed" | null;
  rating: number | null;
  favorite?: boolean;
  episodeWatches: string[];
  episodeLog?: { episodeId: string; count: number; lastWatchId: string; lastWatchedAt: string }[];
};

/**
 * Seasons from an alternative episode order (see SeasonOrderMenu) only exist for display, so
 * mark their episodes individually instead of by season ID.
 */
function seasonWatchInput(season: Season) {
  return season.id.startsWith("group:")
    ? { scope: "episode" as const, ids: season.episodes.map((ep) => ep.id) }
    : { scope: "season" as const, ids: [season.id] };
}

export function useTitleActions() {
  const { t } = useLingui();
  const { titleId, titleName, seasons, setWatchingEp } = useTitleContext();
  const queryClient = useQueryClient();
  const userInfoKey = orpc.tracking.userInfo.queryKey({ input: { id: titleId } });

  const getUserInfo = useCallback(
    () =>
      queryClient.getQueryData<UserInfo>(userInfoKey) ?? {
        status: null,
        rating: null,
        episodeWatches: [],
      },
    [queryClient, userInfoKey],
  );

  const setUserInfo = useCallback(
    (updater: (old: UserInfo) => UserInfo) => {
      const next = queryClient.setQueryData<UserInfo>(userInfoKey, (old) =>
        updater(old ?? { status: null, rating: null, episodeWatches: [] }),
      );
      // Keep Explore lists in sync without refetching them (see invalidateTrackingQueries).
      if (next) patchExploreStatus(queryClient, titleId, next.status);
    },
    [queryClient, userInfoKey, titleId],
  );

  const invalidateAfterMutation = { onSettled: () => void invalidateTrackingQueries(queryClient) };
  const { mutateAsync: watch } = useMutation(
    orpc.tracking.watch.mutationOptions(invalidateAfterMutation),
  );
  const { mutateAsync: unwatch } = useMutation(
    orpc.tracking.unwatch.mutationOptions(invalidateAfterMutation),
  );
  const { mutateAsync: updateStatus } = useMutation(
    orpc.tracking.updateStatus.mutationOptions(invalidateAfterMutation),
  );
  const { mutateAsync: updateRating } = useMutation(
    orpc.tracking.rate.mutationOptions(invalidateAfterMutation),
  );

  const { mutateAsync: removeWatch } = useMutation(
    orpc.tracking.deleteWatch.mutationOptions(invalidateAfterMutation),
  );

  /**
   * "Undo" on the notice after marking an episode by hand: the watch just logged is deleted
   * outright, so a mistaken tap leaves nothing behind (not in the history, stats or year review).
   */
  const undoEpisodeWatch = useCallback(
    async (episodeId: string) => {
      try {
        const info = await queryClient.fetchQuery({
          ...orpc.tracking.userInfo.queryOptions({ input: { id: titleId } }),
          staleTime: 0,
        });
        const watchId = info.episodeLog.find((entry) => entry.episodeId === episodeId)?.lastWatchId;
        if (!watchId) return;
        await removeWatch({ kind: "episode", watchId });
        await queryClient.invalidateQueries({ queryKey: userInfoKey });
        toast.success(t`Undone: that watch wasn't saved`);
      } catch {
        toast.error(t`Couldn't undo it`);
      }
    },
    [queryClient, titleId, userInfoKey, removeWatch, t],
  );

  const catchUp = useCallback(
    async (episodeIds: string[]) => {
      await queryClient.cancelQueries({ queryKey: userInfoKey });
      const prev = getUserInfo();
      const newWatchSet = new Set(prev.episodeWatches);
      for (const id of episodeIds) newWatchSet.add(id);
      const newWatches = [...newWatchSet];

      setUserInfo((old) => ({
        ...old,
        episodeWatches: newWatches,
      }));

      try {
        await watch({ scope: "episode", ids: episodeIds });
        await queryClient.invalidateQueries({ queryKey: userInfoKey });
        const count = episodeIds.length;
        toast.success(
          t`Caught up — marked ${plural(count, { one: "# episode", other: "# episodes" })} as watched`,
        );
      } catch {
        setUserInfo((old) => ({
          ...old,
          episodeWatches: prev.episodeWatches,
          status: prev.status,
        }));
        toast.error(t`Failed to catch up`);
      }
    },
    [getUserInfo, setUserInfo, watch, queryClient, userInfoKey, t],
  );

  const handleStatusChange = useCallback(
    async (status: string | null) => {
      await queryClient.cancelQueries({ queryKey: userInfoKey });
      const prevStatus = getUserInfo().status;
      setUserInfo((old) => ({
        ...old,
        status: status ? "in_watchlist" : null,
      }));
      try {
        await updateStatus({
          id: titleId,
          status: status ? "watchlist" : null,
        });
        toast.success(status ? t`Added to watchlist` : t`Removed from library`);
      } catch {
        setUserInfo((old) => ({ ...old, status: prevStatus }));
        toast.error(t`Failed to update status`);
      }
    },
    [getUserInfo, setUserInfo, queryClient, userInfoKey, titleId, updateStatus, t],
  );

  const handleRating = useCallback(
    async (ratingStars: number) => {
      await queryClient.cancelQueries({ queryKey: userInfoKey });
      const prevRating = getUserInfo().rating;
      setUserInfo((old) => ({ ...old, rating: ratingStars }));
      try {
        await updateRating({
          id: titleId,
          stars: ratingStars,
        });
        toast.success(
          ratingStars > 0
            ? t`Rated ${plural(ratingStars, { one: "# star", other: "# stars" })}`
            : t`Rating removed`,
        );
      } catch {
        setUserInfo((old) => ({ ...old, rating: prevRating }));
        toast.error(t`Failed to update rating`);
      }
    },
    [getUserInfo, setUserInfo, queryClient, userInfoKey, titleId, updateRating, t],
  );

  const { mutateAsync: updateFavorite } = useMutation(
    orpc.tracking.favorite.mutationOptions({
      onSettled: () =>
        void queryClient.invalidateQueries({ queryKey: orpc.library.favorites.queryKey() }),
    }),
  );

  /** The heart: add to or remove from favorites, at once on screen. */
  const handleFavorite = useCallback(async () => {
    await queryClient.cancelQueries({ queryKey: userInfoKey });
    const wasFavorite = getUserInfo().favorite ?? false;
    setUserInfo((old) => ({ ...old, favorite: !wasFavorite }));
    try {
      await updateFavorite({ id: titleId, favorite: !wasFavorite });
      toast.success(wasFavorite ? t`Removed from favorites` : t`Added to favorites`);
    } catch {
      setUserInfo((old) => ({ ...old, favorite: wasFavorite }));
      toast.error(t`Failed to update favorites`);
    }
  }, [getUserInfo, setUserInfo, queryClient, userInfoKey, titleId, updateFavorite, t]);

  const handleWatchMovie = useCallback(async () => {
    await queryClient.cancelQueries({ queryKey: userInfoKey });
    const prevStatus = getUserInfo().status;
    setUserInfo((old) => ({ ...old, status: "completed" }));
    try {
      await watch({ scope: "movie", ids: [titleId] });
      toast.success(t`Marked "${titleName}" as watched`);
    } catch {
      setUserInfo((old) => ({ ...old, status: prevStatus }));
      toast.error(t`Failed to mark as watched`);
    }
  }, [getUserInfo, setUserInfo, queryClient, userInfoKey, titleId, titleName, watch, t]);

  const handleUnwatchMovie = useCallback(async () => {
    await queryClient.cancelQueries({ queryKey: userInfoKey });
    const prevStatus = getUserInfo().status;
    setUserInfo((old) => ({ ...old, status: "in_watchlist" }));
    try {
      await unwatch({ scope: "movie", ids: [titleId] });
      toast.success(t`Marked "${titleName}" as unwatched`);
    } catch {
      setUserInfo((old) => ({ ...old, status: prevStatus }));
      toast.error(t`Failed to mark as unwatched`);
    }
  }, [getUserInfo, setUserInfo, queryClient, userInfoKey, titleId, titleName, unwatch, t]);

  const handleWatchEpisode = useCallback(
    async (
      episodeId: string,
      seasonNum: number,
      epNum: number,
      isWatched: boolean,
      options?: { onChangeDate?: () => void },
    ) => {
      await queryClient.cancelQueries({ queryKey: userInfoKey });
      setWatchingEp(episodeId);

      if (isWatched) {
        const prevWatches = getUserInfo().episodeWatches;
        const prevStatus = getUserInfo().status;
        setUserInfo((old) => ({
          ...old,
          episodeWatches: old.episodeWatches.filter((id) => id !== episodeId),
          status:
            old.status === "completed" || old.status === "caught_up" ? "watching" : old.status,
        }));

        try {
          await unwatch({ scope: "episode", ids: [episodeId] });
          toast.success(t`Unwatched S${seasonNum} E${epNum}`);
        } catch {
          setUserInfo((old) => ({
            ...old,
            episodeWatches: prevWatches,
            status: prevStatus,
          }));
          toast.error(t`Failed to unmark episode`);
        }
      } else {
        const prevWatches = getUserInfo().episodeWatches;
        const prevStatus = getUserInfo().status;
        const currentWatches = prevWatches;
        const newWatches = currentWatches.includes(episodeId)
          ? currentWatches
          : [...currentWatches, episodeId];

        setUserInfo((old) => ({
          ...old,
          episodeWatches: newWatches,
          // Shows "Watched · today" right away, before the server answers
          episodeLog: [
            ...(old.episodeLog ?? []).filter((e) => e.episodeId !== episodeId),
            {
              episodeId,
              count: 1,
              lastWatchId: "",
              lastWatchedAt: new Date().toISOString(),
            },
          ],
          status: old.status === null || old.status === "in_watchlist" ? "watching" : old.status,
        }));

        try {
          await watch({ scope: "episode", ids: [episodeId] });

          const watchedSet = new Set(getUserInfo().episodeWatches);
          const previousUnwatched: string[] = [];
          for (const s of seasons) {
            for (const ep of s.episodes) {
              if (
                s.seasonNumber < seasonNum ||
                (s.seasonNumber === seasonNum && ep.episodeNumber < epNum)
              ) {
                if (!watchedSet.has(ep.id) && ep.id !== episodeId) {
                  previousUnwatched.push(ep.id);
                }
              }
            }
          }

          if (previousUnwatched.length > 0) {
            const count = previousUnwatched.length;
            toast.success(t`Watched S${seasonNum} E${epNum}`, {
              description: t`${plural(count, { one: "# earlier episode", other: "# earlier episodes" })} unwatched`,
              action: {
                label: t`Catch up`,
                onClick: () => catchUp(previousUnwatched),
              },
              cancel: { label: t`Undo`, onClick: () => void undoEpisodeWatch(episodeId) },
              duration: 8000,
            });
          } else if (options?.onChangeDate) {
            // Marked as watched now; the date can be changed right from the notice
            toast.success(t`Watched S${seasonNum} E${epNum}`, {
              description: t`Marked as watched · now`,
              action: { label: t`Change date`, onClick: options.onChangeDate },
              cancel: { label: t`Undo`, onClick: () => void undoEpisodeWatch(episodeId) },
              duration: 8000,
            });
          } else {
            toast.success(t`Watched S${seasonNum} E${epNum}`, {
              action: { label: t`Undo`, onClick: () => void undoEpisodeWatch(episodeId) },
              duration: 8000,
            });
          }
        } catch {
          setUserInfo((old) => ({
            ...old,
            episodeWatches: prevWatches,
            status: prevStatus,
          }));
          toast.error(t`Failed to mark episode`);
        }
      }

      setWatchingEp(null);
    },
    [
      getUserInfo,
      setUserInfo,
      queryClient,
      userInfoKey,
      setWatchingEp,
      seasons,
      catchUp,
      undoEpisodeWatch,
      unwatch,
      watch,
      t,
    ],
  );

  const handleMarkSeason = useCallback(
    async (season: Season) => {
      await queryClient.cancelQueries({ queryKey: userInfoKey });
      const prevWatches = getUserInfo().episodeWatches;
      const prevStatus = getUserInfo().status;
      const watchedSet = new Set(prevWatches);
      const unwatched = season.episodes.filter((ep) => !watchedSet.has(ep.id));
      if (unwatched.length === 0) return;

      const newWatchSet = new Set(watchedSet);
      for (const ep of unwatched) newWatchSet.add(ep.id);
      const newWatches = [...newWatchSet];

      setUserInfo((old) => ({
        ...old,
        episodeWatches: newWatches,
        status: old.status === null || old.status === "in_watchlist" ? "watching" : old.status,
      }));

      try {
        await watch(seasonWatchInput(season));
        await queryClient.invalidateQueries({ queryKey: userInfoKey });

        const currentWatchSet = new Set(getUserInfo().episodeWatches);
        const previousUnwatched: string[] = [];
        for (const s of seasons) {
          if (s.seasonNumber < season.seasonNumber) {
            for (const ep of s.episodes) {
              if (!currentWatchSet.has(ep.id)) {
                previousUnwatched.push(ep.id);
              }
            }
          }
        }

        const seasonNumber = season.seasonNumber;
        const seasonLabel = season.name ?? t`Season ${seasonNumber}`;
        if (previousUnwatched.length > 0) {
          const count = previousUnwatched.length;
          toast.success(t`Watched all of ${seasonLabel}`, {
            description: t`${plural(count, { one: "# earlier episode", other: "# earlier episodes" })} unwatched`,
            action: {
              label: t`Catch up`,
              onClick: () => catchUp(previousUnwatched),
            },
            duration: 8000,
          });
        } else {
          toast.success(t`Watched all of ${seasonLabel}`);
        }
      } catch {
        setUserInfo((old) => ({
          ...old,
          episodeWatches: prevWatches,
          status: prevStatus,
        }));
        toast.error(t`Failed to mark some episodes`);
      }
    },
    [getUserInfo, setUserInfo, seasons, catchUp, watch, queryClient, userInfoKey, t],
  );

  const handleUnmarkSeason = useCallback(
    async (season: Season) => {
      await queryClient.cancelQueries({ queryKey: userInfoKey });
      const prevWatches = getUserInfo().episodeWatches;
      const prevStatus = getUserInfo().status;
      const seasonEpIds = new Set(season.episodes.map((ep) => ep.id));
      setUserInfo((old) => ({
        ...old,
        episodeWatches: old.episodeWatches.filter((id) => !seasonEpIds.has(id)),
        status: old.status === "completed" || old.status === "caught_up" ? "watching" : old.status,
      }));

      try {
        await unwatch(seasonWatchInput(season));
        const seasonNumber = season.seasonNumber;
        const seasonLabel = season.name ?? t`Season ${seasonNumber}`;
        toast.success(t`Unwatched all of ${seasonLabel}`);
      } catch {
        setUserInfo((old) => ({
          ...old,
          episodeWatches: prevWatches,
          status: prevStatus,
        }));
        toast.error(t`Failed to unmark some episodes`);
      }
    },
    [getUserInfo, setUserInfo, queryClient, userInfoKey, unwatch, t],
  );

  const handleMarkAllWatched = useCallback(async () => {
    await queryClient.cancelQueries({ queryKey: userInfoKey });
    const prevWatches = getUserInfo().episodeWatches;
    const prevStatus = getUserInfo().status;
    const allEpIds = seasons.flatMap((s) => s.episodes.map((ep) => ep.id));
    setUserInfo((old) => ({
      ...old,
      episodeWatches: allEpIds,
      status: old.status ?? "watching",
    }));
    try {
      await watch({ scope: "series", ids: [titleId] });
      // Refresh to get server-derived display status (caught_up / completed)
      await queryClient.invalidateQueries({ queryKey: userInfoKey });
      toast.success(t`Marked all episodes as watched`);
    } catch {
      setUserInfo((old) => ({
        ...old,
        episodeWatches: prevWatches,
        status: prevStatus,
      }));
      toast.error(t`Failed to mark all episodes as watched`);
    }
  }, [getUserInfo, setUserInfo, seasons, titleId, watch, queryClient, userInfoKey, t]);

  return {
    handleStatusChange,
    handleRating,
    handleFavorite,
    handleWatchMovie,
    handleUnwatchMovie,
    handleWatchEpisode,
    handleMarkSeason,
    handleUnmarkSeason,
    handleMarkAllWatched,
  };
}
