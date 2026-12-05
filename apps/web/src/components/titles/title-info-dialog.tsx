import { useLingui } from "@lingui/react/macro";
import { IconExternalLink, IconInfoSquareRounded } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { orpc } from "@/lib/orpc/client";
import type { ResolvedTitle } from "@mediarium/api/schemas";
import { i18n } from "@mediarium/i18n";
import { formatDate, formatList, formatNumber } from "@mediarium/i18n/format";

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

function TitleInfoSheet({ title }: { title: ResolvedTitle }) {
  const { t } = useLingui();
  const { data: extras } = useQuery(orpc.titles.extras.queryOptions({ input: { id: title.id } }));
  const facts = extras?.facts;
  const isMovie = title.type === "movie";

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
  const links = [
    { name: "TMDB", url: `https://www.themoviedb.org/${isMovie ? "movie" : "tv"}/${title.tmdbId}` },
    ...(title.imdbId ? [{ name: "IMDb", url: `https://www.imdb.com/title/${title.imdbId}/` }] : []),
    ...(isMovie
      ? [{ name: "Letterboxd", url: `https://letterboxd.com/tmdb/${title.tmdbId}/` }]
      : []),
    { name: "Trakt", url: `https://trakt.tv/search/tmdb/${title.tmdbId}?id_type=${kind}` },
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
        {!isMovie && seasons > 0 && (
          <Row label={t`Seasons`}>{t`${seasons} seasons · ${episodes} episodes`}</Row>
        )}
        {title.contentRating && (
          <Row label={t({ message: "Rating", context: "content rating" })}>
            {title.contentRating}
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
        {extras && extras.companies.length > 0 && (
          <Row label={t`Studios`}>{formatList(extras.companies.map((c) => c.name))}</Row>
        )}
        {extras && extras.networks.length > 0 && (
          <Row label={t`Networks`}>{formatList(extras.networks.map((n) => n.name))}</Row>
        )}
        {facts?.budget != null && <Row label={t`Budget`}>{money(facts.budget)}</Row>}
        {facts?.revenue != null && <Row label={t`Box office`}>{money(facts.revenue)}</Row>}
      </dl>
      <div className="border-border/50 flex flex-wrap justify-center gap-2 border-t px-5 py-4">
        {links.map((link) => (
          <a
            key={link.name}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="border-border/60 hover:border-primary/50 hover:bg-accent/60 inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors"
          >
            {link.name}
            <IconExternalLink aria-hidden={true} className="size-3.5 opacity-60" />
          </a>
        ))}
      </div>
    </>
  );
}
