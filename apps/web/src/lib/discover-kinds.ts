import { useSyncExternalStore } from "react";

/** What Descubrir can show. Books, games, comics and manga are designed but not built yet. */
export const DISCOVER_KINDS = [
  "movie",
  "tv",
  "anime",
  "books",
  "games",
  "comics",
  "manga",
] as const;
export type DiscoverKind = (typeof DISCOVER_KINDS)[number];
export type MediaKind = "movie" | "tv" | "anime";

export function isMediaKind(kind: DiscoverKind): kind is MediaKind {
  return kind === "movie" || kind === "tv" || kind === "anime";
}

export function parseDiscoverKind(value: unknown): DiscoverKind | undefined {
  return DISCOVER_KINDS.includes(value as DiscoverKind) ? (value as DiscoverKind) : undefined;
}

/** Today as YYYY-MM-DD in the browser's time zone, to compare with TMDB release dates. */
export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ─── Last pill used (per browser), one memory per page ───────

function createKindStore(storageKey: string) {
  const listeners = new Set<() => void>();
  let memoryValue: DiscoverKind | null = null;

  function read(): DiscoverKind {
    try {
      return parseDiscoverKind(localStorage.getItem(storageKey)) ?? memoryValue ?? "movie";
    } catch {
      return memoryValue ?? "movie";
    }
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function set(kind: DiscoverKind) {
    memoryValue = kind;
    try {
      localStorage.setItem(storageKey, kind);
    } catch {
      // Private mode: keep it in memory for this visit
    }
    for (const l of listeners) l();
  }

  function useLast(): DiscoverKind {
    return useSyncExternalStore(subscribe, read, () => "movie" as DiscoverKind);
  }

  return { set, useLast };
}

const discoverStore = createKindStore("mediarium:discover:kind");
const followingStore = createKindStore("mediarium:following:kind");

export const setLastDiscoverKind = discoverStore.set;
/** The pill shown when Descubrir opens without one in the address: the last one used. */
export const useLastDiscoverKind = discoverStore.useLast;

export const setLastFollowingKind = followingStore.set;
/** The pill shown when Siguiendo opens without one in the address: the last one used. */
export const useLastFollowingKind = followingStore.useLast;
