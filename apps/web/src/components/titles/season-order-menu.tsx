import { useLingui } from "@lingui/react/macro";
import { IconCheck, IconLoader } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSession } from "@/lib/auth/client";
import { orpc } from "@/lib/orpc/client";

import { useTitleContext } from "./title-context";

const TMDB_ORDER = "tmdb";

/** Admins can change how a show's seasons are grouped (titles are shared by every user). */
export function useCanChangeSeasonOrder() {
  const { data: session } = useSession();
  return session?.user.role === "admin";
}

/**
 * Choose how a show's seasons are grouped: TMDB's own seasons, or one of TMDB's alternative
 * orderings (episode groups) — e.g. One Piece split by story arc (East Blue, Alabasta…) instead
 * of one huge season. Display only: watched episodes are kept.
 */
export function SeasonOrderDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useLingui();
  const { titleId, setSeasons } = useTitleContext();
  const queryClient = useQueryClient();

  const { data, isPending, isError, refetch } = useQuery({
    ...orpc.titles.episodeOrders.queryOptions({ input: { id: titleId } }),
    enabled: open,
    staleTime: 5 * 60_000,
  });

  const { mutate, isPending: saving, variables } = useMutation(
    orpc.titles.setEpisodeOrder.mutationOptions({
      onSuccess: async () => {
        const detailOptions = orpc.titles.get.queryOptions({ input: { id: titleId } });
        await queryClient.invalidateQueries({ queryKey: detailOptions.queryKey });
        const detail = await queryClient.fetchQuery(detailOptions);
        setSeasons(detail.seasons);
        await queryClient.invalidateQueries({
          queryKey: orpc.titles.episodeOrders.queryKey({ input: { id: titleId } }),
        });
        toast.success(t`Season order updated`);
        onOpenChange(false);
      },
      onError: (error) =>
        toast.error(t`Failed to change the season order`, {
          description: error instanceof Error ? error.message : undefined,
        }),
    }),
  );

  const current = data?.current?.id ?? TMDB_ORDER;
  const typeLabels: Record<number, string> = {
    1: t`Original air date`,
    2: t`Absolute`,
    3: t`DVD`,
    4: t`Digital`,
    5: t`Story arc`,
    6: t`Production`,
    7: t`TV`,
  };

  const options = [
    {
      id: TMDB_ORDER,
      name: t`TMDB seasons (default)`,
      detail: t`The usual seasons, as listed on TMDB.`,
    },
    ...(data?.groups ?? []).map((group) => {
      const seasons = group.seasonCount;
      const episodes = group.episodeCount;
      const kind = typeLabels[group.type];
      return {
        id: group.id,
        name: group.name,
        detail: `${kind ? `${kind} · ` : ""}${t`${seasons} seasons · ${episodes} episodes`}`,
      };
    }),
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t`Group seasons by`}</DialogTitle>
          <DialogDescription>
            {t`Some shows can be split differently, e.g. by story arc. Only changes how the list looks: what you've watched is kept. Applies to every user.`}
          </DialogDescription>
        </DialogHeader>

        {isPending ? (
          <div className="text-muted-foreground flex items-center gap-2 py-6 text-sm">
            <IconLoader aria-hidden={true} className="size-4 animate-spin" />
            {t`Loading…`}
          </div>
        ) : isError ? (
          <div className="space-y-3 py-4 text-sm">
            <p className="text-muted-foreground">{t`Couldn't load the options from TMDB.`}</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="text-primary font-medium hover:underline"
            >
              {t`Try again`}
            </button>
          </div>
        ) : (
          <div className="-mx-1 min-h-0 space-y-2 overflow-y-auto px-1 pb-1" role="radiogroup">
            {options.map((option) => {
              const selected = option.id === current;
              const busy = saving && (variables?.groupId ?? TMDB_ORDER) === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={saving}
                  onClick={() => {
                    if (selected) return;
                    mutate({ id: titleId, groupId: option.id === TMDB_ORDER ? null : option.id });
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-start transition-colors disabled:opacity-60 ${
                    selected
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/40 hover:bg-primary/5"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{option.name}</span>
                    <span className="text-muted-foreground block text-sm">{option.detail}</span>
                  </span>
                  {busy ? (
                    <IconLoader aria-hidden={true} className="text-primary size-5 animate-spin" />
                  ) : selected ? (
                    <IconCheck aria-hidden={true} className="text-primary size-5" stroke={2.5} />
                  ) : null}
                </button>
              );
            })}
            {data && data.groups.length === 0 && (
              <p className="text-muted-foreground px-1 pt-1 text-sm">
                {t`TMDB has no other orderings for this show.`}
              </p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
