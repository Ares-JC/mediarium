import { Trans, useLingui } from "@lingui/react/macro";
import { IconChevronDown, IconChevronUp, IconThumbUp } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { TitleCard, TitleCardSkeleton } from "@/components/title-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { orpc } from "@/lib/orpc/client";

function RecommendationsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Skeleton className="size-5 rounded" />
        <Skeleton className="h-6 w-36" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        <TitleCardSkeleton />
        <TitleCardSkeleton />
        <TitleCardSkeleton />
        <TitleCardSkeleton />
        <TitleCardSkeleton />
        <TitleCardSkeleton />
      </div>
    </div>
  );
}

type SortBy = "relevance" | "rating" | "newest";
const INITIAL_COUNT = 12;

export function TitleRecommendations({ titleId }: { titleId: string }) {
  const { t } = useLingui();
  const { data, isLoading } = useQuery(
    orpc.titles.similar.queryOptions({ input: { id: titleId } }),
  );
  const [expanded, setExpanded] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>("relevance");
  const [hideSeen, setHideSeen] = useState(false);

  const items = useMemo(() => {
    if (!data) return [];
    const year = (r: (typeof data.recommendations)[number]) =>
      r.releaseDate ?? r.firstAirDate ?? "";
    let list = data.recommendations;
    // "Hide what I've seen": leave out anything already completed
    if (hideSeen) list = list.filter((r) => data.userStatuses[r.id] !== "completed");
    if (sortBy === "rating")
      list = list.toSorted((a, b) => (b.voteAverage ?? 0) - (a.voteAverage ?? 0));
    if (sortBy === "newest") list = list.toSorted((a, b) => year(b).localeCompare(year(a)));
    return list;
  }, [data, sortBy, hideSeen]);

  if (isLoading) return <RecommendationsSkeleton />;
  if (!data || data.recommendations.length === 0) return null;

  const visible = expanded ? items : items.slice(0, INITIAL_COUNT);
  const hiddenCount = items.length - visible.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <IconThumbUp aria-hidden={true} className="text-primary size-5" />
          <h2 className="font-display text-2xl tracking-tight sm:text-[1.75rem]">
            <Trans>Recommended</Trans>
          </h2>
          <span className="bg-primary/10 text-primary border-primary/25 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums">
            {items.length}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ToggleGroup
            value={[sortBy]}
            onValueChange={(values) =>
              setSortBy((values.find((v) => v !== sortBy) as SortBy | undefined) ?? sortBy)
            }
            variant="outline"
            size="sm"
          >
            <ToggleGroupItem value="relevance">{t`Most relevant`}</ToggleGroupItem>
            <ToggleGroupItem value="rating">{t`Best rated`}</ToggleGroupItem>
            <ToggleGroupItem value="newest">{t`Newest`}</ToggleGroupItem>
          </ToggleGroup>
          <label className="flex cursor-pointer items-center gap-2">
            <Switch size="sm" checked={hideSeen} onCheckedChange={setHideSeen} />
            <span className="text-muted-foreground text-sm">{t`Hide watched`}</span>
          </label>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          {t`You've seen all of these. Nice!`}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {visible.map((rec, i) => (
            <div
              key={rec.id}
              className="animate-stagger-item"
              style={{ "--stagger-index": i % INITIAL_COUNT } as React.CSSProperties}
            >
              <TitleCard
                id={rec.id}
                type={rec.type}
                title={rec.title}
                posterPath={rec.posterPath}
                posterThumbHash={rec.posterThumbHash}
                releaseDate={rec.releaseDate ?? rec.firstAirDate}
                voteAverage={rec.voteAverage}
                userStatus={data.userStatuses[rec.id]}
              />
            </div>
          ))}
        </div>
      )}

      {(hiddenCount > 0 || (expanded && items.length > INITIAL_COUNT)) && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            size="lg"
            className="px-6"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? (
              <>
                <IconChevronUp aria-hidden={true} />
                {t`Show less`}
              </>
            ) : (
              <>
                <IconChevronDown aria-hidden={true} />
                {t`Show ${hiddenCount} more`}
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
