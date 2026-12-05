import { useLingui } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { TmdbLogo } from "@/components/tmdb-logo";
import { orpc } from "@/lib/orpc/client";
import type { ResolvedTitle } from "@mediarium/api/schemas";
import { formatNumber } from "@mediarium/i18n/format";

/** Metacritic's colors: green from 61, yellow from 40, red below. */
function metacriticColor(score: number) {
  if (score >= 61) return "bg-[#66cc33] text-black";
  if (score >= 40) return "bg-[#ffcc33] text-black";
  return "bg-[#ff0000] text-white";
}

function Score({
  label,
  badge,
  value,
  href,
}: {
  label: string;
  badge: ReactNode;
  value: string;
  href?: string;
}) {
  const content = (
    <>
      {badge}
      <span className="text-foreground font-semibold tabular-nums">{value}</span>
    </>
  );
  const className =
    "inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 text-sm backdrop-blur-sm";
  return href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={label}
      aria-label={label}
      className={`${className} transition-colors hover:border-white/25 hover:bg-white/[0.08]`}
    >
      {content}
    </a>
  ) : (
    <span title={label} aria-label={label} className={className}>
      {content}
    </span>
  );
}

/**
 * Scores from several sites in one row, like streaming apps: IMDb, Rotten Tomatoes (critics 🍅
 * and audience 🍿), Metacritic and TMDB. TMDB's is always there; the others need the server's
 * MDBList key and appear once they're known (each title is looked up at most once a week).
 */
export function TitleScores({ title }: { title: ResolvedTitle }) {
  const { t } = useLingui();
  const { data } = useQuery({
    ...orpc.titles.ratings.queryOptions({ input: { id: title.id } }),
    staleTime: 60 * 60 * 1000,
  });

  const tmdbUrl = `https://www.themoviedb.org/${title.type === "movie" ? "movie" : "tv"}/${title.tmdbId}`;
  const tmdbScore = title.voteAverage != null && title.voteAverage > 0 ? title.voteAverage : null;
  const imdb = data?.imdb ?? null;
  const imdbVotes = data?.imdbVotes != null ? formatNumber(data.imdbVotes) : null;
  const tomatoes = data?.tomatoes ?? null;
  const popcorn = data?.popcorn ?? null;
  const metacritic = data?.metacritic ?? null;
  const imdbUrl = data?.imdbId ? `https://www.imdb.com/title/${data.imdbId}/` : undefined;

  if (imdb == null && tomatoes == null && popcorn == null && metacritic == null && !tmdbScore) {
    return null;
  }

  const imdbValue = imdb != null ? imdb.toFixed(1) : "";
  const tmdbValue = tmdbScore != null ? `${Math.round(tmdbScore * 10)}%` : "";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {imdb != null && (
        <Score
          label={imdbVotes ? t`IMDb: ${imdbValue} (${imdbVotes} votes)` : t`IMDb: ${imdbValue}`}
          href={imdbUrl}
          value={imdbValue}
          badge={
            <span className="rounded-[3px] bg-[#f5c518] px-1 text-[0.6875rem] leading-4 font-black text-black">
              IMDb
            </span>
          }
        />
      )}
      {tomatoes != null && (
        <Score
          label={t`Rotten Tomatoes critics: ${tomatoes}%`}
          value={`${tomatoes}%`}
          badge={<span aria-hidden={true}>{tomatoes >= 60 ? "🍅" : "🤢"}</span>}
        />
      )}
      {popcorn != null && (
        <Score
          label={t`Rotten Tomatoes audience: ${popcorn}%`}
          value={`${popcorn}%`}
          badge={<span aria-hidden={true}>🍿</span>}
        />
      )}
      {metacritic != null && (
        <Score
          label={t`Metacritic: ${metacritic}`}
          value={String(metacritic)}
          badge={
            <span
              className={`flex size-5 items-center justify-center rounded-[4px] text-[0.625rem] font-bold ${metacriticColor(metacritic)}`}
            >
              M
            </span>
          }
        />
      )}
      {tmdbScore != null && (
        <Score
          label={t`TMDB: ${tmdbValue}`}
          href={tmdbUrl}
          value={tmdbValue}
          badge={<TmdbLogo className="h-2.5 w-auto" />}
        />
      )}
    </div>
  );
}
