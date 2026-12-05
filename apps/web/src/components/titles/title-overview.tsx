import { plural } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import {
  IconArrowRight,
  IconBuildingBroadcastTower,
  IconCalendarEvent,
  IconChevronLeft,
  IconChevronRight,
  IconExternalLink,
  IconEye,
  IconEyeOff,
  IconHash,
  IconPhoto,
  IconPlayerPlayFilled,
  IconTargetArrow,
  IconUser,
  IconVideo,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useMemo, useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { revealEpisodeTitlesAtom } from "@/lib/atoms/spoilers";
import { episodeProgress, type EpisodeRef, findAiringEpisodes, findNextEpisode } from "@/lib/next-episode";
import { orpc } from "@/lib/orpc/client";
import type { CastMember, ResolvedTitle } from "@mediarium/api/schemas";
import { formatDate, formatNumber, formatShortDate } from "@mediarium/i18n/format";

import { TitleCast } from "./title-cast";
import { useTitleContext, useTitleUserInfo } from "./title-context";
import { TitleRecommendations } from "./title-recommendations";
import type { TitleTab } from "./title-tabs";
import { VideoDialog } from "./trailer-dialog";

/** The Overview tab's extras (tagline, creators, pictures…): one request, kept a while. */
function useTitleExtras(titleId: string) {
  return useQuery({
    ...orpc.titles.extras.queryOptions({ input: { id: titleId } }),
    staleTime: 60 * 60_000,
  });
}

/** The tagline in gold, above the synopsis in the header ("Evil has had many names."). */
export function TitleTagline({ titleId }: { titleId: string }) {
  const { data } = useTitleExtras(titleId);
  if (!data?.tagline) return null;
  return (
    <p className="text-primary font-display text-base font-medium tracking-tight italic sm:text-lg">
      {data.tagline}
    </p>
  );
}

/**
 * Everything in the Overview tab, top to bottom: where you are (next episode and progress, or
 * when you watched the movie), cast and creators, pictures, videos, more like this, and details
 * (networks, companies, keywords and links).
 */
export function TitleOverview({
  title,
  cast,
  openTab,
  about,
}: {
  title: ResolvedTitle;
  cast: CastMember[];
  openTab?: (tab: TitleTab) => void;
  /** Tagline, synopsis and where to watch: the summary at the top. */
  about?: ReactNode;
}) {
  const { data: extras } = useTitleExtras(title.id);
  return (
    <div className="space-y-12">
      {about && <div className="max-w-4xl space-y-4">{about}</div>}
      {title.type === "tv" ? (
        <ShowSpotlight openTab={openTab} status={title.status} />
      ) : (
        <MovieSpotlight />
      )}
      <div className="space-y-6">
        <TitleCast cast={cast} titleType={title.type} />
        <People cast={cast} creators={extras?.creators ?? []} type={title.type} />
      </div>
      {extras && extras.images.length > 0 && <Gallery images={extras.images} />}
      {extras && extras.videos.length > 0 && <Videos videos={extras.videos} />}
      <TitleRecommendations titleId={title.id} />
      <Details title={title} extras={extras} />
    </div>
  );
}

function SectionTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h2 className="font-display flex items-center gap-2.5 text-2xl tracking-tight sm:text-[1.75rem]">
      <span aria-hidden={true} className="text-primary [&_svg]:size-6">
        {icon}
      </span>
      {children}
    </h2>
  );
}

// ─── Where you are ─────────────────────────────────────────────

function useHoursMinutes() {
  const { t } = useLingui();
  return (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return h > 0 ? t`${h} h ${m} min` : t`${m} min`;
  };
}

/** Next episode to watch, the latest or upcoming one, and how far along you are. */
function ShowSpotlight({
  openTab,
  status,
}: {
  openTab?: (tab: TitleTab) => void;
  /** TMDB status ("Returning Series", "Ended"…), for when no next date is known. */
  status: string | null;
}) {
  const { t } = useLingui();
  const { seasons } = useTitleContext();
  const { episodeWatches, firstWatchedAt, lastWatchedAt } = useTitleUserInfo();
  const hoursMinutes = useHoursMinutes();
  const watched = useMemo(() => new Set(episodeWatches), [episodeWatches]);
  const next = useMemo(() => findNextEpisode(seasons, watched), [seasons, watched]);
  const { latest, upcoming } = useMemo(() => findAiringEpisodes(seasons), [seasons]);
  const progress = useMemo(() => episodeProgress(seasons, watched), [seasons, watched]);
  const [reveal, setReveal] = useAtom(revealEpisodeTitlesAtom);
  if (seasons.length === 0) return null;

  // The latest episode isn't repeated when it's the one you're up to
  const showLatest = latest && latest.episode.id !== next?.episode.id;
  const percent = progress.aired > 0 ? (progress.watched / progress.aired) * 100 : 0;

  return (
    <section className="space-y-3">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setReveal(!reveal)}
          aria-pressed={reveal}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs"
        >
          {reveal ? (
            <IconEyeOff aria-hidden={true} className="size-4" />
          ) : (
            <IconEye aria-hidden={true} className="size-4" />
          )}
          {reveal ? t`Hide titles` : t`Reveal titles`}
        </button>
      </div>
      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-3">
        {next ? (
          <EpisodeCard
            ref_={next}
            label={progress.watched > 0 ? t`Up next for you` : t`Start here`}
            accent={true}
            onClick={openTab ? () => openTab("episodes") : undefined}
          />
        ) : progress.watched > 0 && progress.watched >= progress.aired ? (
          <div className="border-primary/30 bg-primary/10 flex flex-col justify-center gap-1 rounded-xl border px-4 py-3.5">
            <p className="text-primary font-display text-lg">{t`You're all caught up`}</p>
            <p className="text-muted-foreground text-sm">
              {upcoming
                ? t`The next episode is coming. You'll see it here.`
                : t`No new episodes announced yet.`}
            </p>
          </div>
        ) : null}
        {upcoming ? (
          <EpisodeCard
            ref_={upcoming}
            label={t`Next to air`}
            upcoming={true}
            hideName={!reveal && !watched.has(upcoming.episode.id)}
          />
        ) : showLatest && latest ? (
          <EpisodeCard
            ref_={latest}
            label={t`Latest episode`}
            hideName={!reveal && !watched.has(latest.episode.id)}
          />
        ) : null}
      </div>

      <div className="border-border/50 bg-card/40 flex flex-col justify-center gap-2.5 rounded-xl border px-4 py-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-display text-2xl tabular-nums">
            {formatNumber(progress.watched)}
            <span className="text-muted-foreground text-lg"> / {formatNumber(progress.aired)}</span>
          </p>
          <p className="text-primary font-mono text-sm font-semibold tabular-nums">
            {Math.round(percent)}%
          </p>
        </div>
        <div className="bg-muted h-2 overflow-hidden rounded-full">
          <div
            className="from-primary to-highlight h-full rounded-full bg-gradient-to-r transition-[width] duration-700"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="text-muted-foreground text-sm">
          {progress.minutesLeft > 0 && progress.watched > 0
            ? t`About ${hoursMinutes(progress.minutesLeft)} left to catch up`
            : plural(progress.aired, { one: "# episode out", other: "# episodes out" })}
        </p>
        {firstWatchedAt && (
          <p className="text-muted-foreground/80 text-xs">
            {t`Started ${formatShortDate(firstWatchedAt)}`}
            {lastWatchedAt ? ` · ${t`last watched ${formatShortDate(lastWatchedAt)}`}` : ""}
          </p>
        )}
        {upcoming?.episode.airDate ? (
          <NextAirDate ref_={upcoming} />
        ) : status === "Ended" || status === "Canceled" ? (
          <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
            <IconCalendarEvent aria-hidden={true} className="size-4 shrink-0" />
            {status === "Canceled" ? t`The series was canceled` : t`The series has ended`}
          </p>
        ) : (
          <p className="text-status-completed flex items-center gap-1.5 text-sm font-medium">
            <IconCalendarEvent aria-hidden={true} className="size-4 shrink-0" />
            {t`Next episode: date to be announced`}
          </p>
        )}
      </div>
      </div>
    </section>
  );
}

/** "Season 24 premieres Jan 5 · in 32 days" (or "Next episode…"), in green. */
function NextAirDate({ ref_: { season, episode, premiere } }: { ref_: EpisodeRef }) {
  const { t } = useLingui();
  const date = formatShortDate(episode.airDate ?? "");
  const n = season.seasonNumber;
  const days = Math.ceil(
    (new Date(`${episode.airDate}T00:00:00`).getTime() - Date.now()) / 86_400_000,
  );
  return (
    <p className="text-status-completed flex items-center gap-1.5 text-sm font-medium">
      <IconCalendarEvent aria-hidden={true} className="size-4 shrink-0" />
      <span>
        {premiere ? t`Season ${n} premieres ${date}` : t`Next episode ${date}`}
        {days > 0 && ` · ${plural(days, { one: "in # day", other: "in # days" })}`}
      </span>
    </p>
  );
}

function EpisodeCard({
  ref_: { season, episode, premiere, finale },
  label,
  accent = false,
  upcoming = false,
  hideName = false,
  onClick,
}: {
  ref_: EpisodeRef;
  label: string;
  accent?: boolean;
  upcoming?: boolean;
  /** Not watched yet: show "Episode 25" instead of its name (no spoilers). */
  hideName?: boolean;
  onClick?: () => void;
}) {
  const { t } = useLingui();
  const days = episode.airDate
    ? Math.ceil((new Date(`${episode.airDate}T00:00:00`).getTime() - Date.now()) / 86_400_000)
    : null;
  const episodeNumber = episode.episodeNumber;
  const code = `S${String(season.seasonNumber).padStart(2, "0")} · E${String(episode.episodeNumber).padStart(2, "0")}`;
  const tag = finale ? t`Season finale` : premiere ? t`Season premiere` : null;

  // Compact: the picture on the side, the details next to it (same facts, half the height)
  const body = (
    <>
      <div className="bg-muted relative aspect-video w-32 shrink-0 self-stretch overflow-hidden sm:w-36 xl:w-40">
        {episode.stillPath ? (
          <img
            src={episode.stillPath}
            alt=""
            loading="lazy"
            className={`size-full object-cover transition-transform duration-300 group-hover:scale-105 ${upcoming ? "opacity-70" : ""}`}
          />
        ) : (
          <IconCalendarEvent
            aria-hidden={true}
            className="text-muted-foreground/30 absolute inset-0 m-auto size-7"
          />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-3.5 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`font-mono text-[0.6875rem] font-semibold tracking-wider uppercase ${accent ? "text-primary" : "text-muted-foreground"}`}
          >
            {label}
          </span>
          {tag && (
            <span className="bg-highlight/90 rounded px-1.5 py-px font-mono text-[0.5625rem] font-bold tracking-wider text-black uppercase">
              {tag}
            </span>
          )}
        </div>
        <p className={`truncate font-medium ${hideName ? "text-muted-foreground" : ""}`}>
          {hideName ? t`Episode ${episodeNumber}` : (episode.name ?? t`Untitled`)}
        </p>
        <p className="text-muted-foreground truncate text-xs">
          <span className="font-mono">{code}</span>
          {episode.runtimeMinutes ? ` · ${episode.runtimeMinutes} min` : ""}
          {episode.airDate ? ` · ${formatShortDate(episode.airDate)}` : ""}
          {upcoming && days != null && days > 0 && (
            <span className="text-highlight font-medium">
              {" · "}
              {plural(days, { one: "in # day", other: "in # days" })}
            </span>
          )}
        </p>
      </div>
    </>
  );
  const className = `group bg-card/50 flex min-h-[5.5rem] overflow-hidden rounded-xl text-start ring-1 transition-shadow ${
    accent ? "ring-primary/40 hover:shadow-primary/10 hover:shadow-lg" : "ring-white/[0.06]"
  }`;
  return onClick ? (
    <button type="button" onClick={onClick} className={className}>
      {body}
    </button>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** A movie: when you watched it and how many times, or a nudge if you haven't yet. */
function MovieSpotlight() {
  const { t } = useLingui();
  const { firstWatchedAt, lastWatchedAt, watchCount } = useTitleUserInfo();
  if (watchCount === 0 || !lastWatchedAt) return null;
  return (
    <section className="border-border/50 bg-card/40 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-2xl border px-5 py-4">
      <div>
        <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          {watchCount > 1 ? t`Last watched` : t`Watched`}
        </p>
        <p className="font-display mt-1 text-xl">{formatDate(lastWatchedAt)}</p>
      </div>
      {watchCount > 1 && (
        <div>
          <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            {t`Times watched`}
          </p>
          <p className="font-display text-primary mt-1 text-xl tabular-nums">{watchCount}</p>
        </div>
      )}
      {watchCount > 1 && firstWatchedAt && (
        <div>
          <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            {t`First time`}
          </p>
          <p className="font-display mt-1 text-xl">{formatDate(firstWatchedAt)}</p>
        </div>
      )}
    </section>
  );
}

// ─── People ────────────────────────────────────────────────────

/** "Created by" (series) or "Directed by" (movies), with photos; linked when we know the person. */
function People({
  cast,
  creators,
  type,
}: {
  cast: CastMember[];
  creators: { tmdbId: number; name: string; profilePath: string | null }[];
  type: "movie" | "tv";
}) {
  const { t } = useLingui();
  const byTmdbId = new Map(cast.map((c) => [c.tmdbId, c]));
  const people =
    type === "tv"
      ? creators.map((c) => ({ ...c, personId: byTmdbId.get(c.tmdbId)?.personId ?? null }))
      : cast
          .filter((c) => c.job === "Director")
          .map((c) => ({
            tmdbId: c.tmdbId,
            name: c.name,
            profilePath: c.profilePath,
            personId: c.personId,
          }));
  const unique = people.filter((p, i) => people.findIndex((q) => q.tmdbId === p.tmdbId) === i);
  if (unique.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-muted-foreground me-1 text-sm font-semibold">
        {type === "tv" ? t`Created by` : t`Directed by`}
      </span>
      {unique.map((p) => {
        const chip = (
          <>
            <span className="bg-muted flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full">
              {p.profilePath ? (
                <img src={p.profilePath} alt="" loading="lazy" className="size-full object-cover" />
              ) : (
                <IconUser aria-hidden={true} className="text-muted-foreground size-4" />
              )}
            </span>
            <span className="text-sm font-medium">{p.name}</span>
          </>
        );
        const className =
          "border-border/60 bg-card/50 flex items-center gap-2.5 rounded-full border py-1 ps-1 pe-4";
        return p.personId ? (
          <Link
            key={p.tmdbId}
            to="/people/$id"
            params={{ id: p.personId }}
            className={`${className} hover:border-primary/40 transition-colors`}
          >
            {chip}
          </Link>
        ) : (
          <span key={p.tmdbId} className={className}>
            {chip}
          </span>
        );
      })}
    </div>
  );
}

// ─── Pictures and videos ───────────────────────────────────────

function Gallery({ images }: { images: { url: string; width: number; height: number }[] }) {
  const { t } = useLingui();
  const [open, setOpen] = useState<number | null>(null);
  const go = (step: number) =>
    setOpen((i) => (i == null ? i : (i + step + images.length) % images.length));

  return (
    <section className="space-y-4">
      <SectionTitle icon={<IconPhoto />}>
        <Trans>Gallery</Trans>
      </SectionTitle>
      <ScrollArea scrollFade hideScrollbar className="-mx-6 sm:-mx-2">
        <div className="flex gap-3 px-6 py-1 sm:px-2">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              onClick={() => setOpen(i)}
              aria-label={t`Picture ${i + 1} of ${images.length}`}
              className="bg-muted aspect-video w-64 shrink-0 overflow-hidden rounded-xl ring-1 ring-white/[0.06] sm:w-80"
            >
              <img
                src={img.url}
                alt=""
                loading="lazy"
                decoding="async"
                className="size-full object-cover transition-transform duration-300 hover:scale-105"
              />
            </button>
          ))}
        </div>
      </ScrollArea>

      <Dialog open={open != null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent
          className="overflow-hidden border-white/10 bg-black p-0 sm:max-w-6xl"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(1);
            if (e.key === "ArrowLeft") go(-1);
          }}
        >
          <DialogTitle className="sr-only">{t`Gallery`}</DialogTitle>
          {open != null && (
            <div className="relative">
              <img
                src={images[open]?.url}
                alt=""
                className="max-h-[85vh] w-full object-contain"
              />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    aria-label={t`Previous`}
                    className="absolute start-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm hover:bg-black/80"
                  >
                    <IconChevronLeft aria-hidden={true} className="size-6 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={() => go(1)}
                    aria-label={t`Next`}
                    className="absolute end-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm hover:bg-black/80"
                  >
                    <IconChevronRight aria-hidden={true} className="size-6 rtl:rotate-180" />
                  </button>
                  <span className="absolute end-3 bottom-3 rounded-full bg-black/60 px-2.5 py-1 font-mono text-xs text-white tabular-nums">
                    {open + 1} / {images.length}
                  </span>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Videos({ videos }: { videos: { key: string; name: string; type: string }[] }) {
  const { t } = useLingui();
  const [playing, setPlaying] = useState<string | null>(null);
  const typeLabel: Record<string, string> = {
    Trailer: t`Trailer`,
    Teaser: t`Teaser`,
    Clip: t`Clip`,
    Featurette: t`Featurette`,
    "Behind the Scenes": t`Behind the scenes`,
  };

  return (
    <section className="space-y-4">
      <SectionTitle icon={<IconVideo />}>
        <Trans>Videos</Trans>
      </SectionTitle>
      <ScrollArea scrollFade hideScrollbar className="-mx-6 sm:-mx-2">
        <div className="flex gap-3 px-6 py-1 sm:px-2">
          {videos.map((video) => (
            <button
              key={video.key}
              type="button"
              onClick={() => setPlaying(video.key)}
              className="group w-64 shrink-0 space-y-2 text-start sm:w-80"
            >
              <div className="bg-muted relative aspect-video overflow-hidden rounded-xl ring-1 ring-white/[0.06]">
                <img
                  src={`https://i.ytimg.com/vi/${video.key}/mqdefault.jpg`}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute inset-0 m-auto flex size-12 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/25 backdrop-blur-sm transition-transform group-hover:scale-110">
                  <IconPlayerPlayFilled aria-hidden={true} className="size-5" />
                </span>
              </div>
              <p className="line-clamp-1 text-sm font-medium">{video.name}</p>
              <p className="text-muted-foreground text-xs">{typeLabel[video.type] ?? video.type}</p>
            </button>
          ))}
        </div>
      </ScrollArea>
      <VideoDialog videoKey={playing} title={t`Video`} onClose={() => setPlaying(null)} />
    </section>
  );
}

// ─── Details ───────────────────────────────────────────────────

type Extras = NonNullable<ReturnType<typeof useTitleExtras>["data"]>;

/** Networks and companies (logos), keywords (open a list of titles) and outside links. */
function Details({ title, extras }: { title: ResolvedTitle; extras?: Extras }) {
  const { t } = useLingui();
  const brands = [...(extras?.networks ?? []), ...(extras?.companies ?? [])].filter(
    (b, i, all) => all.findIndex((x) => x.name === b.name) === i,
  );
  const keywords = extras?.keywords ?? [];
  const tmdbUrl = `https://www.themoviedb.org/${title.type}/${title.tmdbId}`;

  return (
    <section className="border-border/50 bg-card/30 grid gap-8 rounded-3xl border p-5 sm:p-7 lg:grid-cols-[1fr_1.4fr]">
      <div className="space-y-6">
        {brands.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-muted-foreground flex items-center gap-2 text-xs font-semibold tracking-wider uppercase">
              <IconBuildingBroadcastTower aria-hidden={true} className="size-4" />
              {title.type === "tv" ? t`Networks and studios` : t`Studios`}
            </h3>
            <div className="flex flex-wrap gap-2">
              {brands.map((b) => (
                <span
                  key={`${b.tmdbId}-${b.name}`}
                  className="border-border/60 bg-background/40 flex h-11 items-center gap-2.5 rounded-xl border px-3"
                >
                  {b.logoPath && (
                    <span className="flex h-7 w-12 items-center justify-center rounded-md bg-white/90 px-1">
                      <img src={b.logoPath} alt="" loading="lazy" className="max-h-5 max-w-full object-contain" />
                    </span>
                  )}
                  <span className="text-sm">{b.name}</span>
                </span>
              ))}
            </div>
          </div>
        )}
        <div className="space-y-3">
          <h3 className="text-muted-foreground flex items-center gap-2 text-xs font-semibold tracking-wider uppercase">
            <IconExternalLink aria-hidden={true} className="size-4" />
            {t`More on`}
          </h3>
          <div className="flex flex-wrap gap-2">
            {title.imdbId && (
              <a
                href={`https://www.imdb.com/title/${title.imdbId}/`}
                target="_blank"
                rel="noreferrer"
                className="flex h-10 items-center gap-2 rounded-xl bg-[#F5C518] px-3.5 text-sm font-bold text-black transition-opacity hover:opacity-90"
              >
                IMDb
                <IconArrowRight aria-hidden={true} className="size-4 rtl:rotate-180" />
              </a>
            )}
            <a
              href={tmdbUrl}
              target="_blank"
              rel="noreferrer"
              className="flex h-10 items-center gap-2 rounded-xl bg-[#0d253f] px-3.5 text-sm font-bold text-[#01b4e4] ring-1 ring-[#01b4e4]/30 transition-opacity hover:opacity-90"
            >
              TMDB
              <IconArrowRight aria-hidden={true} className="size-4 rtl:rotate-180" />
            </a>
          </div>
        </div>
      </div>

      {keywords.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-muted-foreground flex items-center gap-2 text-xs font-semibold tracking-wider uppercase">
            <IconTargetArrow aria-hidden={true} className="size-4" />
            {t`Keywords`}
          </h3>
          <div className="flex flex-wrap gap-2">
            {keywords.map((k) => (
              <Link
                key={k.id}
                to="/keywords/$id"
                params={{ id: String(k.id) }}
                search={{ name: k.name, type: title.type }}
                className="border-border/60 text-muted-foreground hover:border-primary/40 hover:text-primary flex h-8 items-center gap-1 rounded-full border px-3 text-sm transition-colors"
              >
                <IconHash aria-hidden={true} className="size-3.5 opacity-60" />
                {k.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
