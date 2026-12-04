import { atomWithStorage } from "jotai/utils";

/** Play the trailer silently behind a title's header (computers on Wi-Fi only). Per browser. */
export const backdropTrailerAtom = atomWithStorage("mediarium:backdrop-trailer", true);
