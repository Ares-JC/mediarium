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
/** Ordering built from Sonarr (TVDB numbering); see SONARR_GROUP_ID on the server. */
const SONARR_ORDER = "sonarr";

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
  const basedOnLabel = (basedOn: string) => t`Based on ${basedOn}`;
  const { titleId, setSeasons } = useTitleContext();
  const queryClient = useQueryClient();

  const { data, isPending, isError, refetch } = useQuery({
    ...orpc.titles.episodeOrders.queryOptions({ input: { id: titleId } }),
    enabled: open,
    staleTime: 5 * 60_000,
  });

  const {
    mutate,
    isPending: saving,
    variables,
  } = useMutation(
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
    1: t`By original air date`,
    2: t`Absolute numbering`,
    3: t`DVD release`,
    4: t`Digital / streaming release`,
    5: t`By story arc`,
    6: t`Production order`,
    7: t`TV broadcast`,
  };
  const counts = (seasons: number, episodes: number) =>
    t`${seasons} seasons · ${episodes} episodes`;

  /** Generic names written in English by TMDB contributors, shown in the app's language. */
  const groupName = (name: string) => {
    const key = name.trim().toLowerCase();
    if (key === "seasons") return t`Seasons`;
    if (key === "cours") return t`Cours (broadcast blocks)`;
    return name;
  };

  const options: {
    id: string;
    name: string;
    kind: string;
    stats: string | null;
    source: string;
    basedOn: string | null;
    description?: string;
  }[] = [
    {
      id: TMDB_ORDER,
      name: t`TMDB seasons (default)`,
      kind: t`The usual seasons, as listed on TMDB.`,
      source: "TMDB",
      stats: data?.tmdb ? counts(data.tmdb.seasonCount, data.tmdb.episodeCount) : null,
      basedOn: null,
    },
    ...(data?.groups ?? []).map((group) => ({
      id: group.id,
      name: groupName(group.name),
      kind: typeLabels[group.type] ?? "",
      stats: counts(group.seasonCount, group.episodeCount),
      source: group.id === SONARR_ORDER ? "Sonarr" : "TMDB",
      basedOn: basedOnSource(`${group.name} ${group.description ?? ""}`),
      description:
        group.id === SONARR_ORDER
          ? t`Seasons numbered as on TheTVDB, read from your Sonarr.`
          : group.description,
    })),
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
                  // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a styled choice in a radiogroup; arrow keys and aria-checked are handled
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
                  <span className="min-w-0 flex-1 space-y-1.5">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium">{option.name}</span>
                      <SourceChip label={option.source} />
                      {option.basedOn && (
                        <SourceChip label={basedOnLabel(option.basedOn)} subtle={true} />
                      )}
                    </span>
                    {option.kind && (
                      <span className="text-muted-foreground block text-sm">{option.kind}</span>
                    )}
                    {option.stats && (
                      <span className="text-foreground/85 block font-mono text-xs tracking-tight tabular-nums">
                        {option.stats}
                      </span>
                    )}
                    {option.description && (
                      <span className="text-muted-foreground/80 line-clamp-2 block text-xs italic">
                        {option.description}
                      </span>
                    )}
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

/** Where an ordering comes from: always TMDB, sometimes copied from another site. */
/** Colour per source, so each one is recognisable at a glance. */
const SOURCE_STYLES: Record<string, string> = {
  TMDB: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  Sonarr: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  TVDB: "border-violet-400/40 bg-violet-400/10 text-violet-300",
};

/** Where an ordering comes from (TMDB, Sonarr…), or, subtle, what it was copied from. */
function SourceChip({ label, subtle = false }: { label: string; subtle?: boolean }) {
  return (
    <span
      className={`rounded-md border px-1.5 py-px text-[0.6875rem] font-semibold tracking-wide ${
        subtle
          ? "border-border text-muted-foreground"
          : (SOURCE_STYLES[label] ?? "border-border bg-muted text-foreground")
      }`}
    >
      {label}
    </span>
  );
}

const KNOWN_SOURCES: [RegExp, string][] = [
  [/\btvdb\b/i, "TVDB"],
  [/crunchyroll/i, "Crunchyroll"],
  [/netflix/i, "Netflix"],
  [/funimation/i, "Funimation"],
  [/wikipedia/i, "Wikipedia"],
  [/\bhulu\b/i, "Hulu"],
  [/prime video|amazon/i, "Prime Video"],
  [/disney/i, "Disney+"],
  [/\bhbo\b|\bmax\b/i, "HBO Max"],
  [/\banidb\b/i, "AniDB"],
];

/** "TVDB Order" → "TVDB": the site an ordering was copied from, when its name says so. */
function basedOnSource(name: string) {
  return KNOWN_SOURCES.find(([pattern]) => pattern.test(name))?.[1] ?? null;
}
