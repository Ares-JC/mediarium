import { plural } from "@lingui/core/macro";
import { useLingui } from "@lingui/react/macro";
import { IconArrowUpRight, IconInfoSquareRounded } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { TmdbLogo } from "@/components/tmdb-logo";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { orpc } from "@/lib/orpc/client";
import type { ResolvedTitle } from "@mediarium/api/schemas";
import { i18n } from "@mediarium/i18n";
import { formatDate, formatNumber } from "@mediarium/i18n/format";

import { useTitleContext } from "./title-context";

/** 🇺🇸 from "US". */
function flag(code: string) {
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)));
}

function displayName(code: string, type: "language" | "region") {
  try {
    return new Intl.DisplayNames([i18n.locale], { type }).of(code) ?? code;
  } catch {
    return code;
  }
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(7rem,38%)_1fr] gap-3 px-5 py-2.5 text-sm">
      <dt className="text-muted-foreground font-medium">{label}</dt>
      <dd className="min-w-0 text-end break-words">{children}</dd>
    </div>
  );
}

/**
 * The title's technical sheet in a window: original and official English titles, status, dates,
 * length, language, countries, studios, money, and links to other sites. Opened from a button
 * next to the heart.
 */
export function TitleInfoButton({ title }: { title: ResolvedTitle }) {
  const { t } = useLingui();
  const [open, setOpen] = useState(false);
  const label = t`Technical sheet`;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        className="border-border/60 text-muted-foreground hover:border-primary/50 hover:text-foreground flex size-9 items-center justify-center rounded-full border transition-[color,border-color,transform] active:scale-90"
      >
        <IconInfoSquareRounded aria-hidden={true} className="size-4.5" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[calc(100dvh-2.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
          {open && <TitleInfoSheet title={title} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

const BRANDS_SHOWN = 8;

function TitleInfoSheet({ title }: { title: ResolvedTitle }) {
  const { t } = useLingui();
  const [showAllBrands, setShowAllBrands] = useState(false);
  const { data: extras } = useQuery(orpc.titles.extras.queryOptions({ input: { id: title.id } }));
  const { seasons: showSeasons } = useTitleContext();
  const facts = extras?.facts;
  const isMovie = title.type === "movie";
  // Shows: how long the whole thing takes to watch (regular episodes)
  const totalMinutes = isMovie
    ? 0
    : showSeasons
        .filter((s) => s.seasonNumber !== 0)
        .reduce(
          (sum, s) => sum + s.episodes.reduce((n, ep) => n + (ep.runtimeMinutes ?? 0), 0),
          0,
        );
  const totalHours = Math.round(totalMinutes / 60);
  const showTypes: Record<string, string> = {
    Scripted: t`Scripted`,
    Reality: t`Reality`,
    Documentary: t`Documentary`,
    Miniseries: t`Miniseries`,
    News: t`News`,
    "Talk Show": t`Talk show`,
    Video: t`Video`,
  };
  // Age ratings: this country first, then the US, Mexico and Spain, then the rest
  const preferred = ["US", "MX", "ES", "AR", "CO", "CL", "PE", "BR", "GB", "DE", "FR", "JP"];
  const certifications = [...(facts?.certifications ?? [])]
    .sort((a, b) => {
      const ia = preferred.indexOf(a.region);
      const ib = preferred.indexOf(b.region);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    })
    .slice(0, 6);

  const statusNames: Record<string, string> = {
    Released: t`Released`,
    "Returning Series": t`On air`,
    Ended: t`Ended`,
    Canceled: t`Canceled`,
    "In Production": t`In production`,
    "Post Production": t`Post-production`,
    Planned: t`Planned`,
    Rumored: t`Rumored`,
    Pilot: t`Pilot`,
  };
  const releaseDate = title.releaseDate ?? title.firstAirDate;
  const runtime = title.runtimeMinutes ?? 0;
  const h = Math.floor(runtime / 60);
  const m = runtime % 60;
  const money = (n: number) =>
    formatNumber(n, { style: "currency", currency: "USD", notation: "compact" });
  const seasons = facts?.seasons ?? 0;
  const episodes = facts?.episodes ?? 0;
  const englishTitle =
    title.titleEn && title.titleEn !== title.title && title.titleEn !== title.originalTitle
      ? title.titleEn
      : null;
  const kind = isMovie ? "movie" : "show";
  const brands = [...(extras?.networks ?? []), ...(extras?.companies ?? [])].filter(
    (b, i, all) => all.findIndex((x) => x.name === b.name) === i,
  );
  const hiddenBrands = brands.length - BRANDS_SHOWN;
  // Each site with its own colors, like their buttons
  const links: { name: string; url: string; className: string; badge: ReactNode }[] = [
    ...(title.imdbId
      ? [
          {
            name: "IMDb",
            url: `https://www.imdb.com/title/${title.imdbId}/`,
            className: "bg-[#f5c518] text-black",
            badge: <span className="font-black">IMDb</span>,
          },
        ]
      : []),
    {
      name: "TMDB",
      url: `https://www.themoviedb.org/${isMovie ? "movie" : "tv"}/${title.tmdbId}`,
      className: "bg-[#0d253f] ring-1 ring-[#01b4e4]/30",
      badge: <TmdbLogo className="h-3 w-auto" />,
    },
    ...(isMovie
      ? [
          {
            name: "Letterboxd",
            url: `https://letterboxd.com/tmdb/${title.tmdbId}/`,
            className: "bg-[#202830] text-white ring-1 ring-white/10",
            badge: (
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden={true} className="inline-flex -space-x-1">
                  <span className="size-2.5 rounded-full bg-[#ff8000]" />
                  <span className="size-2.5 rounded-full bg-[#00e054]" />
                  <span className="size-2.5 rounded-full bg-[#40bcf4]" />
                </span>
                Letterboxd
              </span>
            ),
          },
        ]
      : []),
    {
      name: "Trakt",
      url: `https://trakt.tv/search/tmdb/${title.tmdbId}?id_type=${kind}`,
      className: "bg-[#ed1c24] text-white",
      badge: <span>Trakt</span>,
    },
    ...(facts?.homepage
      ? [
          {
            name: t`Official site`,
            url: facts.homepage,
            className: "bg-primary/15 text-primary ring-1 ring-primary/30",
            badge: <span>{t`Official site`}</span>,
          },
        ]
      : []),
  ];

  return (
    <>
      <div className="border-border/50 border-b px-5 pt-5 pb-4">
        <p className="text-muted-foreground text-[0.6875rem] font-semibold tracking-wider uppercase">
          {t`Technical sheet`}
        </p>
        <DialogTitle className="mt-1 pe-8 text-xl">{title.title}</DialogTitle>
      </div>
      <dl className="divide-border/40 min-h-0 divide-y overflow-y-auto overscroll-contain">
        {title.originalTitle && title.originalTitle !== title.title && (
          <Row label={t`Original title`}>{title.originalTitle}</Row>
        )}
        {englishTitle && <Row label={t`English title`}>{englishTitle}</Row>}
        {title.status && <Row label={t`Status`}>{statusNames[title.status] ?? title.status}</Row>}
        {releaseDate && (
          <Row label={isMovie ? t`Release date` : t`First aired`}>{formatDate(releaseDate)}</Row>
        )}
        {!isMovie && facts?.lastAirDate && (
          <Row label={t`Last aired`}>{formatDate(facts.lastAirDate)}</Row>
        )}
        {isMovie && runtime > 0 && (
          <Row label={t`Runtime`}>{h > 0 ? t`${h} h ${m} min` : t`${m} min`}</Row>
        )}
        {!isMovie && totalHours > 0 && (
          <Row label={t`Total time`}>{t`${totalHours} h`}</Row>
        )}
        {!isMovie && facts?.showType && (
          <Row label={t`Type`}>{showTypes[facts.showType] ?? facts.showType}</Row>
        )}
        {!isMovie && seasons > 0 && (
          <Row label={t`Seasons`}>
            {plural(seasons, { one: "# season", other: "# seasons" })}
            {episodes > 0 && ` · ${plural(episodes, { one: "# episode", other: "# episodes" })}`}
          </Row>
        )}
        {title.contentRating && (
          <Row label={t({ message: "Rating", context: "content rating" })}>
            {title.contentRating}
          </Row>
        )}
        {certifications.length > 0 && (
          <Row label={t`Ratings by country`}>
            <span className="inline-flex flex-wrap justify-end gap-1.5">
              {certifications.map((c) => (
                <span
                  key={c.region}
                  title={displayName(c.region, "region")}
                  className="border-border/60 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs"
                >
                  <span aria-hidden={true}>{flag(c.region)}</span>
                  <span className="font-semibold">{c.rating}</span>
                </span>
              ))}
            </span>
          </Row>
        )}
        {title.originalLanguage && (
          <Row label={t`Original language`}>
            <span className="capitalize">{displayName(title.originalLanguage, "language")}</span>
          </Row>
        )}
        {facts && facts.countries.length > 0 && (
          <Row label={t`Country`}>
            <span className="inline-flex flex-col items-end gap-1">
              {facts.countries.map((code) => (
                <span key={code}>
                  <span aria-hidden={true}>{flag(code)}</span> {displayName(code, "region")}
                </span>
              ))}
            </span>
          </Row>
        )}
        {facts?.budget != null && <Row label={t`Budget`}>{money(facts.budget)}</Row>}
        {facts?.revenue != null && <Row label={t`Box office`}>{money(facts.revenue)}</Row>}
        {brands.length > 0 && (
          <div className="space-y-2.5 px-5 py-3.5">
            <dt className="text-muted-foreground text-sm font-medium">
              {isMovie ? t`Studios` : t`Networks and studios`}
            </dt>
            <dd className="flex flex-wrap gap-1.5">
              {(showAllBrands ? brands : brands.slice(0, BRANDS_SHOWN)).map((b) => (
                <span
                  key={`${b.tmdbId}-${b.name}`}
                  className="border-border/60 bg-background/40 flex h-9 items-center gap-2 rounded-lg border ps-1.5 pe-2.5"
                >
                  {b.logoPath ? (
                    <span className="flex h-6 w-10 items-center justify-center rounded bg-white/90 px-1">
                      <img
                        src={b.logoPath}
                        alt=""
                        loading="lazy"
                        className="max-h-4 max-w-full object-contain"
                      />
                    </span>
                  ) : null}
                  <span className="text-xs">{b.name}</span>
                </span>
              ))}
              {brands.length > BRANDS_SHOWN && (
                <button
                  type="button"
                  onClick={() => setShowAllBrands(!showAllBrands)}
                  className="text-primary hover:bg-primary/10 h-9 rounded-lg px-2.5 text-xs font-semibold transition-colors"
                >
                  {showAllBrands ? t`Show less` : t`+${hiddenBrands} more`}
                </button>
              )}
            </dd>
          </div>
        )}
      </dl>
      <div className="border-border/50 flex flex-wrap justify-center gap-2 border-t px-5 py-4">
        {links.map((link) => (
          <a
            key={link.name}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            title={link.name}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-[opacity,transform] hover:opacity-90 active:scale-95 ${link.className}`}
          >
            {link.badge}
            <IconArrowUpRight aria-hidden={true} className="size-3.5 opacity-70" />
          </a>
        ))}
      </div>
    </>
  );
}
