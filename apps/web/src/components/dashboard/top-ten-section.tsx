import { useLingui } from "@lingui/react/macro";
import { IconTrophy } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";

import { RowHeading } from "@/components/explore/row-heading";
import { TitleCard } from "@/components/title-card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { orpc } from "@/lib/orpc/client";

/** How many titles a Top row shows. */
const TOP_COUNT = 10;

/**
 * Today's top 10 movies or series (TMDB trending), each poster with its big rank number in the
 * logo's violet-to-orange gradient behind it.
 */
export function TopTenSection({ type }: { type: "movie" | "tv" }) {
  const { t } = useLingui();
  const { data, isPending } = useQuery(
    orpc.discover.trending.queryOptions({ input: { type, page: 1 } }),
  );

  if (isPending) return <TopTenSkeleton />;
  const items = (data?.items ?? []).slice(0, TOP_COUNT);
  if (items.length === 0) return null;

  return (
    <section className="space-y-4">
      <RowHeading
        heading={type === "movie" ? t`Top 10 movies today` : t`Top 10 series today`}
        icon={<IconTrophy aria-hidden={true} className="text-highlight size-5" />}
        list="trending"
      />
      <ScrollArea scrollFade hideScrollbar className="-mx-6 sm:-mx-2">
        <ol className="flex gap-1 px-6 py-2 sm:gap-2 sm:px-2">
          {items.map((item, i) => (
            <li
              key={item.id}
              className="animate-stagger-item flex shrink-0 items-end"
              style={{ "--stagger-index": i } as React.CSSProperties}
            >
              <span
                aria-hidden={true}
                className="font-display relative z-0 -me-5 bg-gradient-to-b from-[#9B7BFF] to-[#FF8A3D] bg-clip-text pb-12 text-[6.5rem] leading-none font-extrabold tracking-tighter text-transparent select-none [-webkit-text-stroke:2px_var(--background)] sm:-me-6 sm:text-[8.5rem] lg:text-[9.5rem]"
              >
                {i + 1}
              </span>
              <div className="relative z-10 w-[130px] sm:w-[160px] lg:w-[180px]">
                <span className="sr-only">#{i + 1} </span>
                <TitleCard
                  id={item.id}
                  type={item.type}
                  title={item.title}
                  posterPath={item.posterPath}
                  posterThumbHash={item.posterThumbHash}
                  releaseDate={item.releaseDate ?? item.firstAirDate}
                  voteAverage={item.voteAverage}
                  isAnime={item.isAnime}
                  userStatus={data?.userStatuses?.[item.id]}
                  episodeProgress={data?.episodeProgress?.[item.id]}
                />
              </div>
            </li>
          ))}
        </ol>
      </ScrollArea>
    </section>
  );
}

function TopTenSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Skeleton className="size-5 rounded" />
        <Skeleton className="h-6 w-48" />
      </div>
      <div className="flex gap-6 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="w-[150px] shrink-0 sm:w-[190px]">
            <Skeleton className="aspect-[2/3] w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
