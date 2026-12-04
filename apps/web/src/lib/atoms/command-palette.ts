import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";

export const commandPaletteOpenAtom = atom(false);
export const helpOpenAtom = atom(false);
/** Text to start the next search with (e.g. "find this movie" buttons); cleared once used. */
export const commandPaletteQueryAtom = atom("");

const RECENT_KEY = "mediarium:recent-searches";
export const MAX_RECENT = 5;
export const recentSearchesAtom = atomWithStorage<string[]>(RECENT_KEY, []);
