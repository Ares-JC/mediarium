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
      <span className="text-foreground font-bold tabular-nums">{value}</span>
    </>
  );
  const className = "inline-flex items-center gap-1.5 text-sm leading-none";
  return href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={label}
      aria-label={label}
      className={`${className} transition-opacity hover:opacity-75`}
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
 * Scores from several sites in one clean line, like Plex: IMDb, Rotten Tomatoes (critics 🍅 and
 * audience 🍿), Metacritic, AniList (anime) and TMDB. IMDb comes from IMDb's official ratings
 * file and AniList needs no key; Rotten Tomatoes and Metacritic need the server's MDBList key.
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
  const anilist = data?.anilist ?? null;
  const imdbId = data?.imdbId ?? title.imdbId;
  const imdbUrl = imdbId ? `https://www.imdb.com/title/${imdbId}/` : undefined;

  if (
    imdb == null &&
    tomatoes == null &&
    popcorn == null &&
    metacritic == null &&
    anilist == null &&
    !tmdbScore
  ) {
    return null;
  }

  const imdbValue = imdb != null ? imdb.toFixed(1) : "";
  const tmdbValue = tmdbScore != null ? `${Math.round(tmdbScore * 10)}%` : "";

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {imdb != null && (
        <Score
          label={imdbVotes ? t`IMDb: ${imdbValue} (${imdbVotes} votes)` : t`IMDb: ${imdbValue}`}
          href={imdbUrl}
          value={imdbValue}
          badge={
            <span className="rounded-[3px] bg-[#f5c518] px-1 py-px text-[0.625rem] leading-3 font-black text-black">
              IMDb
            </span>
          }
        />
      )}
      {tomatoes != null && (
        <Score
          label={t`Rotten Tomatoes critics: ${tomatoes}%`}
          value={`${tomatoes}%`}
          badge={
            <span aria-hidden={true} className="text-[0.9375rem]">
              {tomatoes >= 60 ? "🍅" : "🤢"}
            </span>
          }
        />
      )}
      {popcorn != null && (
        <Score
          label={t`Rotten Tomatoes audience: ${popcorn}%`}
          value={`${popcorn}%`}
          badge={
            <span aria-hidden={true} className="text-[0.9375rem]">
              🍿
            </span>
          }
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
      {anilist != null && (
        <Score
          label={t`AniList: ${anilist}%`}
          value={`${anilist}%`}
          badge={
            <span className="rounded-[3px] bg-[#02a9ff] px-1 py-px text-[0.625rem] leading-3 font-black text-white">
              AL
            </span>
          }
        />
      )}
      {tmdbScore != null && (
        <Score
          label={t`TMDB: ${tmdbValue}`}
          href={tmdbUrl}
          value={tmdbValue}
          badge={<TmdbLogo className="h-3 w-auto" />}
        />
      )}
    </div>
  );
}
