import { useLingui } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { TmdbLogo } from "@/components/tmdb-logo";
import { orpc } from "@/lib/orpc/client";
import type { ResolvedTitle } from "@mediarium/api/schemas";
import { formatNumber } from "@mediarium/i18n/format";

/** A ripe tomato: critics liked it (60% or more). */
function TomatoIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden={true} className="size-4">
      <circle cx="8" cy="9.2" r="5.8" fill="#fa320a" />
      <ellipse cx="6" cy="7.4" rx="1.6" ry="1" fill="#ff7a59" opacity="0.7" />
      <path
        d="M8 3.6c-.6-1-1.8-1.5-3-1.2.9.3 1.5.8 1.8 1.5-1 .1-1.9.6-2.4 1.4 1.2-.3 2.3-.2 3.2.4.4-.5 1.1-.8 1.8-.8.9 0 1.7.3 2.4.8-.3-.9-1.1-1.6-2.2-1.9.3-.7.9-1.2 1.7-1.4-1.2-.2-2.6.3-3.3 1.2Z"
        fill="#00912d"
      />
    </svg>
  );
}

/** A green splat: critics didn't like it (under 60%). */
function SplatIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden={true} className="size-4">
      <path
        d="M8 1.6c.7 1.4 1 2.5 2.2 2.3 1-.2 1.7-1.6 2.6-1.2.8.4-.3 1.8.3 2.6.6.8 2.2.4 2.3 1.3.1.9-1.6 1-1.6 2s1.4 1.6.9 2.4c-.5.8-1.9-.2-2.6.4-.7.6-.1 2.3-1 2.6-.9.3-1.4-1.3-2.4-1.3s-1.5 1.6-2.4 1.3c-.9-.3-.2-2-.9-2.6-.7-.6-2.1.4-2.6-.4-.5-.8.9-1.4.9-2.4S.6 7.4.7 6.5c.1-.9 1.7-.5 2.3-1.3.6-.8-.5-2.2.3-2.6.9-.4 1.6 1 2.6 1.2C7 4.1 7.3 3 8 1.6Z"
        fill="#0fc755"
      />
    </svg>
  );
}

/** A full popcorn bucket: the audience liked it (60% or more). */
function PopcornIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden={true} className="size-4">
      <circle cx="5" cy="4.6" r="2" fill="#ffe7a3" />
      <circle cx="8" cy="3.6" r="2.2" fill="#fff3cf" />
      <circle cx="11" cy="4.6" r="2" fill="#ffe7a3" />
      <path d="M3 6h10l-1.4 8.4a1 1 0 0 1-1 .8H5.4a1 1 0 0 1-1-.8Z" fill="#fa320a" />
      <path d="M6.2 6h1.2l-.3 9.2H6Zm2.4 0h1.2l-.1 9.2H8.8Z" fill="#fff" opacity="0.9" />
    </svg>
  );
}

/** A tipped-over green bucket: the audience didn't like it (under 60%). */
function SpilledPopcornIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden={true} className="size-4">
      <path d="M2.2 9.4 9.6 4l4.2 6.6-7 3.4a1 1 0 0 1-1.2-.3Z" fill="#0fc755" />
      <path d="m5 7.4 1 .4 2.6 5-1 .4Zm2.2-1.6 1-.2 2.6 4.8-.9.5Z" fill="#c9f7d8" opacity="0.8" />
      <circle cx="12.4" cy="12.8" r="1.4" fill="#ffe7a3" />
      <circle cx="14" cy="10.9" r="1.1" fill="#ffe7a3" />
    </svg>
  );
}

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
 * Scores from several sites in one clean line, like Plex: IMDb, Rotten Tomatoes (critics: tomato
 * or splat; audience: full or spilled popcorn, at 60%), Metacritic, AniList (anime) and TMDB. IMDb comes from IMDb's official ratings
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
    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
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
          badge={tomatoes >= 60 ? <TomatoIcon /> : <SplatIcon />}
        />
      )}
      {popcorn != null && (
        <Score
          label={t`Rotten Tomatoes audience: ${popcorn}%`}
          value={`${popcorn}%`}
          badge={popcorn >= 60 ? <PopcornIcon /> : <SpilledPopcornIcon />}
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
