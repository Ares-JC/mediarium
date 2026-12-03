/** Full-page lists reachable from Explore's rows ("See all"), as /explore?list=… */
export const EXPLORE_LISTS = ["trending", "movies", "tv", "anime"] as const;
export type ExploreList = (typeof EXPLORE_LISTS)[number];

export function parseExploreList(value: unknown): ExploreList | undefined {
  return EXPLORE_LISTS.includes(value as ExploreList) ? (value as ExploreList) : undefined;
}

/** TMDB's animation genre for TV (used, with Japanese as the language, for anime). */
export const ANIME_GENRE_ID = 16;
