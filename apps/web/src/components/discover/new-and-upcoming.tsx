import { useLingui } from "@lingui/react/macro";
import { IconCalendarEvent, IconSparkles } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useMemo } from "react";

import { RowHeading } from "@/components/explore/row-heading";
import { TitleRow } from "@/components/explore/title-row";
import { ScrollArea } from "@/components/ui/scroll-area";
import { currentYear, nowMs } from "@/lib/clock";
import { type MediaKind, todayIso } from "@/lib/discover-kinds";
import { ANIME_GENRE_ID } from "@/lib/explore-lists";
import { EXPLORE_STALE_MS } from "@/lib/explore-prefs";
import { orpc } from "@/lib/orpc/client";
import { thumbHashToUrl } from "@/lib/thumbhash";
import { i18n } from "@mediarium/i18n";

const DAY_MS = 86_400_000;

/** "What's new" for a type: recent releases with enough votes to be real, newest first. */
export function NewReleasesRow({ kind }: { kind: MediaKind }) {
  const { t } = useLingui();
  const year = currentYear();
  const { data } = useQuery({
    ...orpc.discover.browse.queryOptions({
      input: {
        type: kind === "movie" ? "movie" : "tv",
        sortBy: "primary_release_date.desc",
        yearMin: year - 1,
        yearMax: year,
        ...(kind === "anime" ? { genreId: ANIME_GENRE_ID, anime: true } : {}),
      },
    }),
    staleTime: EXPLORE_STALE_MS,
  });

  const today = todayIso();
  const items = (data?.items ?? []).filter((item) => {
    const date = item.releaseDate ?? item.firstAirDate;
    if (!date || date > today) return false;
    return kind === "tv" ? !item.isAnime : true;
  });
  if (items.length === 0) return null;

  return (
    <TitleRow
      heading={kind === "anime" ? t`New anime` : t`What's new`}
      icon={<IconSparkles aria-hidden={true} className="text-primary size-5" />}
      items={items}
      userStatuses={data?.userStatuses}
      episodeProgress={data?.episodeProgress}
    />
  );
}

/**
 * "Most anticipated": titles people are already talking about (trending or popular on TMDB)
 * that haven't come out yet, soonest first, each with its date instead of a rank.
 */
export function MostAnticipatedRow({ kind }: { kind: MediaKind }) {
  const { t } = useLingui();
  const type = kind === "movie" ? "movie" : "tv";
  const { data: trending } = useQuery({
    ...orpc.discover.trending.queryOptions({ input: { type, page: 1 } }),
    staleTime: EXPLORE_STALE_MS,
  });
  const { data: popular } = useQuery({
    ...orpc.discover.popular.queryOptions({ input: { type } }),
    staleTime: EXPLORE_STALE_MS,
  });

  const items = useMemo(() => {
    const today = todayIso();
    const seen = new Set<string>();
    return [...(trending?.items ?? []), ...(popular?.items ?? [])]
      .filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        const date = item.releaseDate ?? item.firstAirDate;
        if (!date || date <= today) return false;
        if (kind === "anime") return !!item.isAnime;
        if (kind === "tv") return !item.isAnime;
        return true;
      })
      .sort((a, b) =>
        (a.releaseDate ?? a.firstAirDate ?? "").localeCompare(
          b.releaseDate ?? b.firstAirDate ?? "",
        ),
      );
  }, [trending?.items, popular?.items, kind]);

  if (items.length === 0) return null;
  const now = nowMs();

  return (
    <section className="space-y-4">
      <RowHeading
        heading={t`Most anticipated`}
        icon={<IconCalendarEvent aria-hidden={true} className="text-primary size-5" />}
      />
      <ScrollArea scrollFade hideScrollbar className="-mx-6 sm:-mx-2">
        <ul className="flex gap-3 px-6 py-2 sm:px-2">
          {items.map((item, i) => {
            const date = (item.releaseDate ?? item.firstAirDate) as string;
            const [y, m, d] = date.split("-").map(Number);
            const when = new Date(y, m - 1, d);
            const days = Math.max(1, Math.ceil((when.getTime() - now) / DAY_MS));
            const placeholder = thumbHashToUrl(item.posterThumbHash);
            return (
              <li
                key={item.id}
                className="animate-stagger-item shrink-0"
                style={{ "--stagger-index": i } as React.CSSProperties}
              >
                <Link
                  to="/titles/$id"
                  params={{ id: item.id }}
                  className="border-border/50 bg-card/60 hover:border-primary/40 hover:bg-card flex w-[290px] items-center gap-3 rounded-2xl border p-2.5 transition-colors"
                >
                  <div className="bg-primary/15 text-primary flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl font-mono">
                    <span className="text-[0.625rem] font-semibold tracking-wider uppercase">
                      {new Intl.DateTimeFormat(i18n.locale, { month: "short" })
                        .format(when)
                        .replace(".", "")}
                    </span>
                    <span className="text-foreground text-xl leading-tight font-semibold">
                      {when.getFullYear() === currentYear() ? d : when.getFullYear()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.9375rem] font-semibold">{item.title}</p>
                    <p className="text-muted-foreground mt-0.5 font-mono text-xs">
                      {days === 1 ? t`tomorrow` : t`in ${days} days`}
                    </p>
                  </div>
                  <div
                    className="bg-muted h-16 w-11 shrink-0 overflow-hidden rounded-lg"
                    style={
                      placeholder
                        ? { backgroundImage: `url(${placeholder})`, backgroundSize: "cover" }
                        : undefined
                    }
                  >
                    {item.posterPath && (
                      <img
                        src={item.posterPath}
                        alt=""
                        className="size-full object-cover"
                        loading="lazy"
                      />
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </ScrollArea>
    </section>
  );
}
