import { msg } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import {
  IconArrowRight,
  IconBookmark,
  IconCalendarCheck,
  IconChartBar,
  IconCircleCheck,
  IconClock,
  IconDeviceTv,
  IconFlame,
  IconHeart,
  IconMovie,
  IconPlayerPlay,
  IconPlus,
  IconSettings,
  IconSparkles,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useId } from "react";

import { StatsSectionSkeleton } from "@/components/dashboard/stats-display";
import { StatsSection } from "@/components/dashboard/stats-section";
import { InstallAppCard } from "@/components/install-app-card";
import { RouteError } from "@/components/route-error";
import { TitleCard } from "@/components/title-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { orpc } from "@/lib/orpc/client";
import { thumbHashToUrl } from "@/lib/thumbhash";
import type { ProfileOverview } from "@mediarium/api/schemas";
import { i18n } from "@mediarium/i18n";
import { formatNumber } from "@mediarium/i18n/format";

const WATCHLIST_INPUT = {
  page: 1,
  limit: 20,
  statuses: ["in_watchlist" as const],
  sortBy: "added_at" as const,
  sortDirection: "desc" as const,
};

/** The user's own page: who they are, how much they've watched, and what's waiting. */
export const Route = createFileRoute("/_app/profile")({
  staleTime: 30_000,
  loader: async ({ context }) => {
    // Lists and charts load on their own; the summary is local and quick
    void context.queryClient.prefetchQuery(
      orpc.library.list.queryOptions({ input: WATCHLIST_INPUT }),
    );
    void context.queryClient.prefetchQuery(orpc.library.favorites.queryOptions());
    await Promise.all([
      context.queryClient.ensureQueryData(orpc.library.profile.queryOptions()),
      context.queryClient.ensureQueryData(orpc.library.stats.queryOptions()),
    ]);
  },
  head: () => ({ meta: [{ title: `${i18n._(msg`Profile`)} — Mediarium` }] }),
  pendingComponent: ProfileSkeleton,
  errorComponent: RouteError,
  component: ProfilePage,
});

/** Viewer levels, one per threshold in core's LEVEL_HOURS. */
const LEVEL_NAMES = [
  msg`Newcomer`,
  msg`Viewer`,
  msg`Fan`,
  msg`Film buff`,
  msg`Binge-watcher`,
  msg`Expert`,
  msg`Legend`,
  msg`Immortal`,
];

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="-mx-6 -mt-6 h-44 rounded-none sm:mx-0 sm:mt-0 sm:rounded-2xl" />
      <div className="flex items-center gap-4">
        <Skeleton className="size-20 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <StatsSectionSkeleton />
    </div>
  );
}

function ProfilePage() {
  const { t } = useLingui();
  const { session } = Route.useRouteContext();
  const { name, email, image, role } = session.user;
  const { data: overview } = useQuery(orpc.library.profile.queryOptions());
  const { data: libraryStats } = useQuery(orpc.library.stats.queryOptions());
  const initial = name?.charAt(0).toUpperCase() ?? "?";
  const handle = email?.split("@")[0];

  const hours = Math.floor((overview?.minutesWatched ?? 0) / 60);
  const longestStreak = overview?.longestStreakDays ?? 0;
  const coverUrl = overview?.cover?.backdropPath ?? null;
  const coverPlaceholder = thumbHashToUrl(overview?.cover?.backdropThumbHash);

  return (
    <div className="space-y-8">
      {/* Cover: the most-watched series' backdrop, faded into the page */}
      <div className="relative -mx-6 -mt-6 sm:mx-0 sm:mt-0">
        <div
          className="from-primary/40 via-primary/10 to-highlight/20 relative h-40 overflow-hidden bg-gradient-to-br sm:h-52 sm:rounded-2xl"
          style={
            coverPlaceholder
              ? { backgroundImage: `url(${coverPlaceholder})`, backgroundSize: "cover" }
              : undefined
          }
        >
          {coverUrl && (
            <img
              src={coverUrl}
              alt=""
              aria-hidden={true}
              className="absolute inset-0 size-full object-cover opacity-70"
            />
          )}
          <div className="to-background absolute inset-0 bg-gradient-to-b from-transparent via-transparent" />
          <Link
            to="/settings"
            aria-label={t`Settings`}
            className="absolute end-4 top-4 flex size-11 items-center justify-center rounded-full border border-white/10 bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65"
          >
            <IconSettings aria-hidden={true} className="size-5" />
          </Link>
        </div>

        <div className="relative -mt-12 flex flex-wrap items-end gap-4 px-6 sm:px-6">
          <Avatar className="ring-background size-24 ring-4">
            <AvatarImage src={image || undefined} alt={name} />
            <AvatarFallback className="bg-card font-display text-primary text-3xl">
              {initial}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 pb-1">
            <h1 className="font-display truncate text-3xl tracking-tight sm:text-4xl">
              {name}
              {role === "admin" && (
                <Badge className="bg-primary/10 text-primary ms-2 rounded-md border-0 align-middle">
                  <Trans>Admin</Trans>
                </Badge>
              )}
            </h1>
            {handle && <p className="text-primary mt-1 truncate font-mono text-sm">@{handle}</p>}
          </div>
          {overview && <LevelGauge level={overview.level} hours={hours} />}
        </div>
      </div>

      {/* Quick numbers: time, streak, finished */}
      {overview && (
        <div className="grid grid-cols-3 gap-2 text-center">
          <QuickNumber
            icon={IconClock}
            value={`${formatNumber(hours)} h`}
            label={<Trans>watched</Trans>}
          />
          <QuickNumber
            icon={IconFlame}
            value={formatNumber(overview.currentStreakDays)}
            label={<Trans>days in a row</Trans>}
            hint={t`Best: ${longestStreak}`}
          />
          <QuickNumber
            icon={IconCircleCheck}
            value={formatNumber(libraryStats?.completed ?? 0)}
            label={<Trans>completed</Trans>}
          />
        </div>
      )}

      <YearBanner />

      {overview && <StatisticsCards overview={overview} />}

      <FavoritesRow />

      <section className="space-y-4">
        <h2 className="font-display flex items-center gap-2 text-2xl tracking-tight">
          <IconPlayerPlay aria-hidden={true} className="text-primary size-5" />
          <Trans>Recent activity</Trans>
        </h2>
        <StatsSection />
      </section>

      <WatchlistRow />

      <InstallAppCard />
    </div>
  );
}

/** Semicircle that fills toward the next level, in the brand gradient, with the level's name. */
function LevelGauge({ level, hours }: { level: ProfileOverview["level"]; hours: number }) {
  const { t } = useLingui();
  const gradientId = `level-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const name = LEVEL_NAMES[level.level - 1] ?? LEVEL_NAMES[0];
  const progress =
    level.nextHours == null
      ? 1
      : Math.min(1, Math.max(0, (hours - level.fromHours) / (level.nextHours - level.fromHours)));
  // Arc from left to right over the top: half a circle of radius 34
  const arc = Math.PI * 34;
  const toNext = level.nextHours == null ? null : Math.max(0, level.nextHours - hours);

  return (
    <div
      className="flex flex-col items-center pb-1"
      title={toNext == null ? undefined : t`${toNext} h to the next level`}
    >
      <div className="relative h-12 w-20">
        <svg viewBox="0 0 80 46" aria-hidden={true} className="absolute inset-0 size-full">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#8F6CFF" />
              <stop offset="1" stopColor="#FF8A3D" />
            </linearGradient>
          </defs>
          <path
            d="M6 42 A34 34 0 0 1 74 42"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            className="text-border"
          />
          <path
            d="M6 42 A34 34 0 0 1 74 42"
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={arc}
            strokeDashoffset={arc * (1 - progress)}
          />
        </svg>
        <span className="font-display absolute inset-x-0 bottom-0 text-center text-2xl leading-none font-bold">
          {level.level}
        </span>
      </div>
      <span className="text-highlight mt-1.5 font-mono text-[0.6875rem] font-semibold tracking-[0.14em] uppercase">
        {i18n._(name)}
      </span>
    </div>
  );
}

function QuickNumber({
  icon: Icon,
  value,
  label,
  hint,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  value: string;
  label: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="border-border/40 bg-card/40 rounded-2xl border px-2 py-3" title={hint}>
      <Icon aria-hidden={true} className="text-highlight mx-auto size-4" />
      <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums sm:text-xl">{value}</p>
      <p className="text-muted-foreground text-xs">{label}</p>
    </div>
  );
}

/** Watch time split into the two largest units, e.g. "2 mo 5 d" or "3 d 4 h". */
function useWatchTime(minutes: number) {
  const { t } = useLingui();
  const totalHours = Math.floor(minutes / 60);
  const days = Math.floor(totalHours / 24);
  const months = Math.floor(days / 30);
  const restDays = days % 30;
  const restHours = totalHours % 24;
  const restMinutes = Math.floor(minutes % 60);
  if (months > 0) return t`${months} mo ${restDays} d`;
  if (days > 0) return t`${days} d ${restHours} h`;
  return t`${totalHours} h ${restMinutes} min`;
}

function StatisticsCards({ overview }: { overview: ProfileOverview }) {
  const watchTime = useWatchTime(overview.minutesWatched);
  const cards = [
    {
      icon: IconDeviceTv,
      value: formatNumber(overview.seriesWatched),
      label: <Trans>Series</Trans>,
      accent: true,
    },
    {
      icon: IconMovie,
      value: formatNumber(overview.moviesWatched),
      label: <Trans>Movies</Trans>,
      accent: true,
    },
    {
      icon: IconCalendarCheck,
      value: formatNumber(overview.episodesWatched),
      label: <Trans>Episodes</Trans>,
    },
    { icon: IconClock, value: watchTime, label: <Trans>Watch time</Trans> },
  ];
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display flex items-center gap-2 text-2xl tracking-tight">
          <IconChartBar aria-hidden={true} className="text-primary size-5" />
          <Trans>Statistics</Trans>
        </h2>
        <Link to="/history" className="text-primary shrink-0 text-sm font-medium hover:underline">
          <Trans>See all</Trans>
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((card, i) => (
          <div
            key={i}
            className={`animate-stagger-item rounded-2xl border p-4 text-center ${
              card.accent ? "border-primary/40 bg-primary/[0.07]" : "border-border/40 bg-card/40"
            }`}
            style={{ "--stagger-index": i } as React.CSSProperties}
          >
            <p className="text-muted-foreground flex items-center justify-center gap-1.5 text-xs font-semibold tracking-wider uppercase">
              <card.icon aria-hidden={true} className="size-3.5" />
              {card.label}
            </p>
            <p
              className={`font-display mt-2 text-2xl tracking-tight tabular-nums sm:text-3xl ${
                card.accent ? "text-primary" : ""
              }`}
            >
              {card.value}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** "My watchlist": what's waiting, newest first, with a way to add more. */
function WatchlistRow() {
  const { data, isPending } = useQuery(orpc.library.list.queryOptions({ input: WATCHLIST_INPUT }));
  const items = data?.items ?? [];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display flex items-center gap-2 text-2xl tracking-tight">
          <IconBookmark aria-hidden={true} className="text-primary size-5" />
          <Trans>My watchlist</Trans>
        </h2>
        {items.length > 0 && (
          <Link to="/library" className="text-primary shrink-0 text-sm font-medium hover:underline">
            <Trans>See all</Trans>
          </Link>
        )}
      </div>
      <ScrollArea scrollFade hideScrollbar className="-mx-6 sm:-mx-2">
        <div className="flex gap-4 px-6 py-2 sm:px-2">
          {isPending &&
            Array.from({ length: 5 }).map((_, i) => (
              <Skeleton
                key={i}
                className="aspect-[2/3] w-[150px] shrink-0 rounded-xl sm:w-[180px]"
              />
            ))}
          {items.map((item, i) => (
            <div
              key={item.id}
              className="animate-stagger-item w-[150px] shrink-0 sm:w-[180px] lg:w-[200px]"
              style={{ "--stagger-index": i } as React.CSSProperties}
            >
              <TitleCard
                id={item.id}
                type={item.type}
                title={item.title}
                posterPath={item.posterPath}
                posterThumbHash={item.posterThumbHash}
                releaseDate={item.releaseDate ?? item.firstAirDate}
                voteAverage={item.voteAverage}
                userStatus={item.userStatus}
              />
            </div>
          ))}
          {!isPending && (
            <Link
              to="/explore"
              className="border-border/60 text-muted-foreground hover:border-primary/40 hover:text-primary flex aspect-[2/3] w-[150px] shrink-0 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed transition-colors sm:w-[180px] lg:w-[200px]"
            >
              <IconPlus aria-hidden={true} className="size-7" />
              <span className="text-sm">
                <Trans>Add to watchlist</Trans>
              </span>
            </Link>
          )}
        </div>
      </ScrollArea>
    </section>
  );
}

/** The year being summed up: this one, or last year during January. */
function reviewYear(today = new Date()) {
  return today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
}

/** Door to "Your year in Mediarium", in the brand gradient. */
function YearBanner() {
  const year = reviewYear();
  return (
    <Link
      to="/year"
      search={{ year }}
      className="group from-primary/30 via-primary/10 to-highlight/25 border-primary/30 hover:border-primary/60 relative flex items-center gap-4 overflow-hidden rounded-2xl border bg-gradient-to-r px-5 py-4 transition-colors"
    >
      <span className="bg-primary/20 text-primary flex size-11 shrink-0 items-center justify-center rounded-full">
        <IconSparkles aria-hidden={true} className="size-5.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-display block text-lg leading-tight tracking-tight sm:text-xl">
          <Trans>Your {year} in Mediarium</Trans>
        </span>
        <span className="text-muted-foreground block text-sm">
          <Trans>Your hours, your top series and movies, your favorite genres.</Trans>
        </span>
      </span>
      <IconArrowRight
        aria-hidden={true}
        className="text-primary size-5 shrink-0 transition-transform group-hover:translate-x-1 rtl:rotate-180"
      />
    </Link>
  );
}

/** Titles marked with the heart, newest first. Hidden until there is one. */
function FavoritesRow() {
  const { data } = useQuery(orpc.library.favorites.queryOptions());
  const items = data?.items ?? [];
  if (items.length === 0) return null;

  return (
    <section className="space-y-4">
      <h2 className="font-display flex items-center gap-2 text-2xl tracking-tight">
        <IconHeart aria-hidden={true} className="size-5 text-rose-400" />
        <Trans>Favorites</Trans>
        <span className="font-mono text-sm font-medium text-rose-300/80 tabular-nums">
          {items.length}
        </span>
      </h2>
      <ScrollArea scrollFade hideScrollbar className="-mx-6 sm:-mx-2">
        <div className="flex gap-4 px-6 py-2 sm:px-2">
          {items.map((item, i) => (
            <div
              key={item.id}
              className="animate-stagger-item w-[150px] shrink-0 sm:w-[180px] lg:w-[200px]"
              style={{ "--stagger-index": i } as React.CSSProperties}
            >
              <TitleCard
                id={item.id}
                type={item.type}
                title={item.title}
                posterPath={item.posterPath}
                posterThumbHash={item.posterThumbHash}
                releaseDate={item.releaseDate ?? item.firstAirDate}
                voteAverage={item.voteAverage}
              />
            </div>
          ))}
        </div>
      </ScrollArea>
    </section>
  );
}
