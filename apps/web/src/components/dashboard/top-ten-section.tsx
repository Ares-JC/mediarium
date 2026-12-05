import { useLingui } from "@lingui/react/macro";
import { IconTrophy } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useId } from "react";

import { RowHeading } from "@/components/explore/row-heading";
import { TitleCard } from "@/components/title-card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { currentYear } from "@/lib/clock";
import { type MediaKind, todayIso } from "@/lib/discover-kinds";
import { ANIME_GENRE_ID } from "@/lib/explore-lists";
import { orpc } from "@/lib/orpc/client";

/** How many titles a Top row shows. */
const TOP_COUNT = 10;

/**
 * Today's top 10 for a content type. Movies and series follow TMDB's trending list; anime, the
 * most popular new Japanese animation on air this season. Only what has already come out counts: a big premiere
 * people are searching for (but can't watch yet) belongs in "Most anticipated", not here.
 * Each rank is a big outlined number in the logo's violet-to-orange gradient, laid half over
 * the poster's lower-left corner.
 */
export function TopTenSection({ type }: { type: MediaKind }) {
  const { t } = useLingui();
  const trending = useQuery({
    ...orpc.discover.trending.queryOptions({
      input: { type: type === "movie" ? "movie" : "tv", page: 1 },
    }),
    enabled: type !== "anime",
  });
  const anime = useQuery({
    ...orpc.discover.browse.queryOptions({
      // New anime on air this season, most popular first: what people watch and talk about
      // now, not the long-running classics (started in the last 5 years)
      input: {
        type: "tv",
        genreId: ANIME_GENRE_ID,
        anime: true,
        airingNow: true,
        yearMin: currentYear() - 5,
        sortBy: "popularity.desc",
      },
    }),
    enabled: type === "anime",
  });
  const query = type === "anime" ? anime : trending;
  const { data, isPending } = query;

  if (isPending) return <TopTenSkeleton />;
  const today = todayIso();
  const items = (data?.items ?? [])
    .filter((item) => {
      const date = item.releaseDate ?? item.firstAirDate;
      if (!date || date > today) return false;
      return type === "tv" ? !item.isAnime : true;
    })
    .slice(0, TOP_COUNT);
  if (items.length === 0) return null;
  const heading =
    type === "movie"
      ? t`Top 10 movies today`
      : type === "tv"
        ? t`Top 10 series today`
        : t`Top 10 anime`;

  return (
    <section className="space-y-4">
      <RowHeading
        heading={heading}
        icon={<IconTrophy aria-hidden={true} className="text-highlight size-5" />}
        list={type === "anime" ? "anime" : "trending"}
      />
      <ScrollArea scrollFade hideScrollbar className="-mx-6 sm:-mx-2">
        <ol className="flex gap-3 px-6 py-2 sm:gap-4 sm:px-2">
          {items.map((item, i) => {
            const rank = i + 1;
            const wide = rank >= 10;
            return (
              <li
                key={item.id}
                className={`group/rank animate-stagger-item relative shrink-0 ${
                  // Room on the left for the half of the number outside the poster
                  wide ? "ps-[4.25rem] sm:ps-20 lg:ps-[5.75rem]" : "ps-10 sm:ps-12 lg:ps-[3.25rem]"
                }`}
                style={{ "--stagger-index": i } as React.CSSProperties}
              >
                <div className="relative z-10 w-[150px] sm:w-[180px] lg:w-[200px]">
                  <span className="sr-only">#{rank} </span>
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
                <RankNumber rank={rank} />
              </li>
            );
          })}
        </ol>
      </ScrollArea>
    </section>
  );
}

/**
 * The rank, drawn as an outline (gradient edge, see-through inside) so the poster still shows
 * through it. Sits over the poster's bottom-left, above the card's caption.
 */
function RankNumber({ rank }: { rank: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradientId = `rank-gradient-${uid}`;
  const maskId = `rank-mask-${uid}`;
  const wide = rank >= 10;
  // Sora digits are ~0.62em wide; the box fits them with a little room for the stroke
  const width = wide ? 150 : 84;
  const text = {
    x: 4,
    y: 106,
    fontFamily: "'Sora Variable', 'DM Sans Variable', sans-serif",
    fontWeight: 800,
    fontSize: 124,
    letterSpacing: -8,
  };
  return (
    <svg
      aria-hidden={true}
      viewBox={`0 0 ${width} 112`}
      // While the poster is hovered (or focused), the number fades and slides behind it (its
      // layer drops under the poster halfway through), so the cover shows whole
      className="pointer-events-none absolute start-0 bottom-[3.5rem] z-20 h-[6.5rem] w-auto drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)] transition-[opacity,translate,z-index] duration-500 ease-out select-none group-focus-within/rank:z-0 group-focus-within/rank:translate-x-4 group-focus-within/rank:opacity-40 group-hover/rank:z-0 group-hover/rank:translate-x-4 group-hover/rank:opacity-40 sm:h-[7.75rem] lg:h-[8.5rem]"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B49BFF" />
          <stop offset="0.55" stopColor="#8F6CFF" />
          <stop offset="1" stopColor="#FF8A3D" />
        </linearGradient>
        {/* Hides the inner half of the stroke: the variable font's digits are built from
            overlapping pieces, and stroking them would draw those seams too */}
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height="112">
          <rect width={width} height="112" fill="white" />
          <text {...text} fill="black">
            {rank}
          </text>
        </mask>
      </defs>
      <text {...text} fill="rgba(13, 11, 20, 0.35)">
        {rank}
      </text>
      <text
        {...text}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth="7"
        strokeLinejoin="round"
        mask={`url(#${maskId})`}
      >
        {rank}
      </text>
    </svg>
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
          <div key={i} className="w-[150px] shrink-0 sm:w-[180px] lg:w-[200px]">
            <Skeleton className="aspect-[2/3] w-full rounded-2xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
