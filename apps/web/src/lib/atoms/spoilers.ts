import { atomWithStorage } from "jotai/utils";

/**
 * Show the names and synopses of episodes not watched yet. Off by default, so the next episode's
 * title doesn't give anything away; saved per browser.
 */
export const revealEpisodeTitlesAtom = atomWithStorage("mediarium:reveal-episode-titles", false);
