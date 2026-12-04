import type { Season } from "@mediarium/api/schemas";

/** Extra season holding episodes an alternative ordering skipped (named by the server). */
export const OTHER_EPISODES = "Other episodes";

type Episode = Season["episodes"][number];
export interface EpisodeRef {
  season: Season;
  episode: Episode;
  /** First or last episode of its season (for "Season premiere" / "Season finale" tags). */
  premiere: boolean;
  finale: boolean;
}

/** Story order: every regular episode, specials and extras aside. */
function storyEpisodes(seasons: Season[]): EpisodeRef[] {
  return seasons
    .filter((season) => season.seasonNumber !== 0 && season.name !== OTHER_EPISODES)
    .flatMap((season) =>
      season.episodes.map((episode, i) => ({
        season,
        episode,
        premiere: i === 0,
        finale: i === season.episodes.length - 1,
      })),
    );
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * The episode to watch next: the first unwatched one after the last one watched (an old gap
 * doesn't send you back to season 1), or the first episode when nothing's watched. Only episodes
 * that already aired count.
 */
export function findNextEpisode(seasons: Season[], watched: Set<string>): EpisodeRef | null {
  const story = storyEpisodes(seasons);
  let lastWatched = -1;
  story.forEach(({ episode }, i) => {
    if (watched.has(episode.id)) lastWatched = i;
  });
  const next = story.slice(lastWatched + 1).find(({ episode }) => !watched.has(episode.id));
  if (!next || (next.episode.airDate && next.episode.airDate > todayIso())) return null;
  return next;
}

/** The last episode that already aired, and the next one still to air (if it has a date). */
export function findAiringEpisodes(seasons: Season[]) {
  const today = todayIso();
  const dated = storyEpisodes(seasons).filter(({ episode }) => episode.airDate);
  const aired = dated.filter(({ episode }) => (episode.airDate ?? "") <= today);
  const upcoming = dated.find(({ episode }) => (episode.airDate ?? "") > today) ?? null;
  return { latest: aired.at(-1) ?? null, upcoming };
}

/** Aired episodes, how many are watched, and the minutes left to watch. */
export function episodeProgress(seasons: Season[], watched: Set<string>) {
  const today = todayIso();
  const aired = storyEpisodes(seasons).filter(
    ({ episode }) => !episode.airDate || episode.airDate <= today,
  );
  let watchedCount = 0;
  let minutesLeft = 0;
  for (const { episode } of aired) {
    if (watched.has(episode.id)) watchedCount++;
    else minutesLeft += episode.runtimeMinutes ?? 0;
  }
  return { aired: aired.length, watched: watchedCount, minutesLeft };
}
