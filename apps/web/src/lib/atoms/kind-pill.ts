import { atom } from "jotai";

import type { DiscoverKind } from "@/lib/discover-kinds";

/**
 * Set while the type pills of Descubrir or Siguiendo are scrolled out of view: the top bar then
 * shows the active type as a small pill with a menu of the others. Null when they're on screen.
 */
export const kindPillAtom = atom<{ page: "discover" | "following"; kind: DiscoverKind } | null>(
  null,
);
