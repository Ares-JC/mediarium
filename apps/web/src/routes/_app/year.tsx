import { msg, plural } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import {
  IconCalendarStats,
  IconClock,
  IconDeviceTv,
  IconFlame,
  IconMovie,
  IconShare,
  IconSparkles,
  IconStarFilled,
  IconTrophy,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { RouteError } from "@/components/route-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { orpc } from "@/lib/orpc/client";
import type { YearReview } from "@mediarium/api/schemas";
import { i18n } from "@mediarium/i18n";
import { formatDate, formatNumber } from "@mediarium/i18n/format";

/** The year shown when none is in the address: this one, or last year during January. */
function defaultYear(today = new Date()) {
  return today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
}

/**
 * "Your year in Mediarium": a yearly summary of everything watched, worked out from local data
 * on the server (no outside calls). One page per calendar year, with the other years as chips.
 */
export const Route = createFileRoute("/_app/year")({
  validateSearch: (search: Record<string, unknown>): { year?: number } => {
    const year = Number(search.year);
    return Number.isInteger(year) && year >= 1900 && year <= 2100 ? { year } : {};
  },
  head: () => ({ meta: [{ title: `${i18n._(msg`Your year`)} — Mediarium` }] }),
  errorComponent: RouteError,
  component: YearPage,
});

function monthName(month: number, style: "long" | "narrow" = "long") {
  return formatDate(new Date(2024, month, 1), { year: undefined, day: undefined, month: style });
}

function weekdayName(day: number) {
  // 2024-09-01 was a Sunday (day 0)
  const name = formatDate(new Date(2024, 8, 1 + day), {
    year: undefined,
    month: undefined,
    day: undefined,
    weekday: "long",
  });
  return name.charAt(0).toLocaleUpperCase(i18n.locale) + name.slice(1);
}

function YearPage() {
  const { year: requested } = Route.useSearch();
  const year = requested ?? defaultYear();
  const { data, isPending } = useQuery(orpc.library.yearReview.queryOptions({ input: { year } }));

  return (
    <div className="mx-auto max-w-4xl space-y-10 pb-6">
      <YearHero year={year} years={data?.years ?? [year]} />
      {isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-3xl" />
          <Skeleton className="h-56 w-full rounded-3xl" />
        </div>
      ) : !data || data.minutesWatched + data.episodesWatched + data.moviesWatched === 0 ? (
        <EmptyYear year={year} />
      ) : (
        <YearContent review={data} />
      )}
    </div>
  );
}

function YearHero({ year, years }: { year: number; years: number[] }) {
  return (
    <header className="relative space-y-5 overflow-hidden pt-4 text-center">
      <div
        aria-hidden={true}
        className="from-primary/35 via-primary/5 to-highlight/25 pointer-events-none absolute inset-x-0 -top-20 h-72 rounded-full bg-gradient-to-r opacity-60 blur-3xl"
      />
      <p className="text-highlight relative font-mono text-xs font-semibold tracking-[0.3em] uppercase">
        <Trans>Your year in Mediarium</Trans>
      </p>
      <h1 className="font-display from-primary to-highlight relative bg-gradient-to-r bg-clip-text text-[5.5rem] leading-none font-bold tracking-tight text-transparent tabular-nums sm:text-[8rem]">
        {year}
      </h1>
      {years.length > 1 && (
        <nav className="relative flex flex-wrap justify-center gap-2">
          {years.map((y) => (
            <Link
              key={y}
              to="/year"
              search={{ year: y }}
              aria-current={y === year ? "page" : undefined}
              className={`rounded-full border px-3.5 py-1.5 font-mono text-sm tabular-nums transition-colors ${
                y === year
                  ? "border-primary bg-primary text-primary-foreground font-semibold"
                  : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {y}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

function EmptyYear({ year }: { year: number }) {
  return (
    <div className="border-border/60 flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-16 text-center">
      <IconCalendarStats aria-hidden={true} className="text-muted-foreground/50 size-12" />
      <p className="text-muted-foreground max-w-sm text-base">
        <Trans>Nothing watched in {year} yet. Mark what you watch and come back.</Trans>
      </p>
    </div>
  );
}

function YearContent({ review }: { review: YearReview }) {
  const { t } = useLingui();
  const firstOfYearLabel = (date: string) => {
    const when = formatDate(date, { year: undefined, month: "short" });
    return t`First of the year (${when})`;
  };
  const hours = Math.round(review.minutesWatched / 60);
  const fullDays = Math.floor(review.minutesWatched / 60 / 24);
  const topSeries = review.topSeries[0];

  async function share() {
    const year = review.year;
    const hoursText = formatNumber(hours);
    const episodes = formatNumber(review.episodesWatched);
    const movies = formatNumber(review.moviesWatched);
    const seriesName = topSeries?.title ?? "";
    const lines = [
      t`My ${year} in Mediarium`,
      t`${hoursText} hours watched`,
      t`${episodes} episodes · ${movies} movies`,
      ...(topSeries ? [t`Series of the year: ${seriesName}`] : []),
    ];
    const text = lines.join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast.success(t`Summary copied`);
    } catch {
      // Closing the share sheet isn't an error
    }
  }

  return (
    <div className="space-y-12">
      {/* Watch time, the headline */}
      <section className="border-primary/30 from-primary/15 to-highlight/10 relative overflow-hidden rounded-3xl border bg-gradient-to-br p-6 text-center sm:p-10">
        <IconClock aria-hidden={true} className="text-primary mx-auto size-7" />
        <p className="font-display mt-3 text-6xl leading-none font-bold tracking-tight tabular-nums sm:text-7xl">
          {formatNumber(hours)}
        </p>
        <p className="text-muted-foreground mt-2 text-lg">
          {plural(hours, { one: "hour watched", other: "hours watched" })}
        </p>
        {fullDays > 0 && (
          <p className="text-highlight mt-3 text-sm font-medium">
            {plural(fullDays, {
              one: "That's # full day in front of the screen",
              other: "That's # full days in front of the screen",
            })}
          </p>
        )}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MiniStat
            icon={IconDeviceTv}
            value={review.seriesWatched}
            label={t({ message: "Series", context: "count of TV series" })}
          />
          <MiniStat icon={IconSparkles} value={review.episodesWatched} label={t`Episodes`} />
          <MiniStat icon={IconMovie} value={review.moviesWatched} label={t`Movies`} />
          <MiniStat
            icon={IconFlame}
            value={review.longestStreakDays}
            label={t`Best streak (days)`}
          />
        </div>
      </section>

      <MonthsChart review={review} />

      {review.topSeries.length > 0 && <TopSeries review={review} />}
      {review.topMovies.length > 0 && <TopMovies review={review} />}
      {review.topGenres.length > 0 && <TopGenres review={review} />}

      {/* Little facts */}
      <section className="grid gap-3 sm:grid-cols-3">
        <Fact label={t`Days with something watched`} value={formatNumber(review.daysWatched)} />
        {review.favoriteWeekday != null && (
          <Fact label={t`Your favorite day`} value={weekdayName(review.favoriteWeekday)} />
        )}
        {review.firstWatch && (
          <Fact
            label={firstOfYearLabel(review.firstWatch.date)}
            value={review.firstWatch.title}
            to={review.firstWatch.titleId}
          />
        )}
      </section>

      <div className="flex justify-center">
        <Button size="lg" onClick={share} className="h-12 rounded-full px-6 text-base">
          <IconShare aria-hidden={true} className="size-5" />
          {t`Share my year`}
        </Button>
      </div>
    </div>
  );
}

function MiniStat({
  icon: Icon,
  value,
  label,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  value: number;
  label: string;
}) {
  return (
    <div className="bg-background/40 rounded-2xl px-3 py-4">
      <Icon aria-hidden={true} className="text-primary mx-auto size-4.5" />
      <p className="font-display mt-1.5 text-2xl font-semibold tabular-nums sm:text-3xl">
        {formatNumber(value)}
      </p>
      <p className="text-muted-foreground text-xs">{label}</p>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-2xl tracking-tight sm:text-3xl">{children}</h2>;
}

/** Hours per month as bars; the busiest month in orange. */
function MonthsChart({ review }: { review: YearReview }) {
  const max = Math.max(1, ...review.monthMinutes);
  const busiest = review.busiestMonth;
  const busiestName = busiest ? monthName(busiest - 1) : "";
  return (
    <section className="space-y-5">
      <SectionTitle>
        {busiest ? (
          <Trans>Your biggest month was {busiestName}</Trans>
        ) : (
          <Trans>Month by month</Trans>
        )}
      </SectionTitle>
      <div className="border-border/50 bg-card/40 flex h-52 items-end gap-1.5 rounded-3xl border px-4 pt-6 pb-3 sm:gap-3 sm:px-6">
        {review.monthMinutes.map((minutes, i) => {
          const top = busiest === i + 1;
          const hours = Math.round(minutes / 60);
          return (
            <div
              key={i}
              className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
              title={`${monthName(i)}: ${formatNumber(hours)} h`}
            >
              {top && (
                <span className="text-highlight font-mono text-[0.6875rem] font-semibold tabular-nums">
                  {formatNumber(hours)}h
                </span>
              )}
              <div
                className={`w-full max-w-10 rounded-t-lg transition-[height] duration-700 ${
                  top
                    ? "from-highlight to-highlight/60 bg-gradient-to-t"
                    : "from-primary/80 to-primary/40 bg-gradient-to-t"
                }`}
                style={{ height: `${Math.max(minutes > 0 ? 4 : 1, (minutes / max) * 100)}%` }}
              />
              <span
                className={`text-[0.6875rem] uppercase ${top ? "text-highlight font-semibold" : "text-muted-foreground"}`}
              >
                {monthName(i, "narrow")}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** The series of the year in big, then the next four. */
function TopSeries({ review }: { review: YearReview }) {
  const { t } = useLingui();
  const [first, ...rest] = review.topSeries;
  if (!first) return null;
  return (
    <section className="space-y-5">
      <SectionTitle>
        <Trans>Series of the year</Trans>
      </SectionTitle>
      <Link
        to="/titles/$id"
        params={{ id: first.titleId }}
        className="group relative block overflow-hidden rounded-3xl"
      >
        <div className="bg-muted aspect-[16/8] w-full sm:aspect-[16/6]">
          {(first.backdropPath ?? first.posterPath) && (
            <img
              src={first.backdropPath ?? first.posterPath ?? ""}
              alt=""
              className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7">
          <div className="min-w-0">
            <p className="text-highlight flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wider uppercase">
              <IconTrophy aria-hidden={true} className="size-4" />
              #1
            </p>
            <p className="font-display mt-1 truncate text-3xl font-semibold text-white sm:text-4xl">
              {first.title}
            </p>
          </div>
          <p className="shrink-0 text-end text-white/85">
            <span className="font-display block text-3xl font-bold tabular-nums">
              {formatNumber(first.episodes)}
            </span>
            <span className="text-sm">{t`episodes`}</span>
          </p>
        </div>
      </Link>
      {rest.length > 0 && (
        <ol className="grid gap-2 sm:grid-cols-2">
          {rest.map((item, i) => (
            <li key={item.titleId}>
              <Link
                to="/titles/$id"
                params={{ id: item.titleId }}
                className="hover:bg-card/70 bg-card/40 flex items-center gap-4 rounded-2xl p-2.5 pe-4 ring-1 ring-white/[0.06] transition-colors"
              >
                <span className="text-muted-foreground w-6 text-center font-mono text-sm tabular-nums">
                  {i + 2}
                </span>
                <div className="bg-muted aspect-[2/3] w-12 shrink-0 overflow-hidden rounded-lg">
                  {item.posterPath && (
                    <img
                      src={item.posterPath}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  )}
                </div>
                <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
                <span className="text-muted-foreground shrink-0 font-mono text-sm tabular-nums">
                  {formatNumber(item.episodes)} {t`ep`}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function TopMovies({ review }: { review: YearReview }) {
  return (
    <section className="space-y-5">
      <SectionTitle>
        <Trans>Your movies of the year</Trans>
      </SectionTitle>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {review.topMovies.map((movie) => (
          <Link
            key={movie.titleId}
            to="/titles/$id"
            params={{ id: movie.titleId }}
            className="group space-y-1.5"
          >
            <div className="bg-muted relative aspect-[2/3] overflow-hidden rounded-xl ring-1 ring-white/[0.06]">
              {movie.posterPath && (
                <img
                  src={movie.posterPath}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              )}
              {movie.rating != null && (
                <span className="absolute end-1.5 top-1.5 flex items-center gap-0.5 rounded-full bg-black/70 px-1.5 py-0.5 text-xs font-semibold text-amber-300 backdrop-blur-sm">
                  <IconStarFilled aria-hidden={true} className="size-3" />
                  {movie.rating}
                </span>
              )}
            </div>
            <p className="line-clamp-2 text-sm leading-snug">{movie.title}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

function TopGenres({ review }: { review: YearReview }) {
  const max = Math.max(1, ...review.topGenres.map((g) => g.watches));
  return (
    <section className="space-y-5">
      <SectionTitle>
        <Trans>Your genres</Trans>
      </SectionTitle>
      <ol className="space-y-3">
        {review.topGenres.map((genre, i) => (
          <li key={genre.name} className="flex items-center gap-4">
            <span className="text-muted-foreground w-5 text-center font-mono text-sm tabular-nums">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className={`truncate font-medium ${i === 0 ? "text-highlight" : ""}`}>
                  {genre.name}
                </span>
                <span className="text-muted-foreground font-mono text-xs tabular-nums">
                  {formatNumber(genre.watches)}
                </span>
              </div>
              <div className="bg-muted mt-1.5 h-2 overflow-hidden rounded-full">
                <div
                  className={`h-full rounded-full ${i === 0 ? "bg-highlight" : "from-primary to-primary/60 bg-gradient-to-r"}`}
                  style={{ width: `${(genre.watches / max) * 100}%` }}
                />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Fact({ label, value, to }: { label: string; value: string; to?: string }) {
  const body = (
    <>
      <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
        {label}
      </p>
      <p className="font-display mt-1.5 truncate text-xl">{value}</p>
    </>
  );
  const className = "border-border/50 bg-card/40 block rounded-2xl border p-4";
  return to ? (
    <Link to="/titles/$id" params={{ id: to }} className={`${className} hover:border-primary/40`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
