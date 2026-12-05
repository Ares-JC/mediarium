import { useLingui } from "@lingui/react/macro";
import { IconInfoCircle, IconListDetails, IconStack2, IconTrophy } from "@tabler/icons-react";
import { useSetAtom } from "jotai";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { navTitleTabsAtom } from "@/lib/atoms/title-tabs";

import { CollectionPanel, useCollection } from "./title-collection";
import { useTitleContext, useTitleUserInfo } from "./title-context";
import { TitleSeasons } from "./title-seasons";

export type TitleTab = "overview" | "episodes" | "saga";

export function parseTitleTab(value: unknown): TitleTab | undefined {
  return value === "overview" || value === "episodes" || value === "saga" ? value : undefined;
}

/** Height of the top bar (px): once the header's marker passes it, the tabs show up there. */
const NAV_TABS_OFFSET = 68;

/** Extra season holding episodes an alternative ordering skipped (named by the server). */
const OTHER_EPISODES = "Other episodes";

/**
 * Which tab is open: Overview | Episodes for shows, Overview | Saga for movies in a saga, or
 * Overview alone. Saga doesn't replace the page: it opens the saga in a window over it (a short
 * list to look at), so Overview stays selected. Shared by the buttons (in the header, next to
 * the poster, and up in the top bar once scrolled) and the content below.
 */
export function useTitleTabs({
  tab: requested,
  onTabChange,
}: {
  tab?: TitleTab;
  /** `push`: a new history entry (opening a window), so the phone's Back button closes it. */
  onTabChange?: (tab: TitleTab, options?: { push?: boolean }) => void;
}) {
  const { titleType, seasons } = useTitleContext();
  const saga = useCollection();
  const panelRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [localTab, setLocalTab] = useState<TitleTab | undefined>(requested);
  const wanted = onTabChange ? requested : localTab;
  // Whether the open window was opened from this page (then closing it goes Back in history)
  const openedHere = useRef(false);

  const hasEpisodes = titleType === "tv" && seasons.length > 0;
  const second: TitleTab | null = hasEpisodes ? "episodes" : saga ? "saga" : null;
  // The page itself always shows the Overview; Episodes and Saga open in a window over it
  const active: TitleTab = "overview";
  const dialog =
    wanted === "episodes" && hasEpisodes ? "episodes" : wanted === "saga" && saga ? "saga" : null;

  function openDialog(kind: "episodes" | "saga") {
    if (onTabChange) {
      openedHere.current = true;
      onTabChange(kind, { push: true });
    } else setLocalTab(kind);
  }

  function closeDialog() {
    if (!onTabChange) {
      setLocalTab("overview");
      return;
    }
    if (openedHere.current) {
      openedHere.current = false;
      window.history.back();
    } else onTabChange("overview");
  }

  function select(next: TitleTab) {
    if (next === "episodes" || next === "saga") {
      openDialog(next);
      return;
    }
    // Overview: only when the header is scrolled away (the tabs are up in the top bar), back to
    // the top of the page
    const bar = barRef.current;
    if (!bar || bar.getBoundingClientRect().bottom > NAV_TABS_OFFSET) return;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const regular = seasons.filter(
    (season) => season.seasonNumber !== 0 && season.name !== OTHER_EPISODES,
  );

  return {
    active,
    second,
    saga,
    sagaOpen: dialog === "saga",
    episodesOpen: dialog === "episodes",
    setSagaOpen: (open: boolean) => (open ? openDialog("saga") : closeDialog()),
    setEpisodesOpen: (open: boolean) => (open ? openDialog("episodes") : closeDialog()),
    select,
    panelRef,
    barRef,
    seasonCount: regular.length,
    episodeCount: regular.reduce((sum, season) => sum + season.episodes.length, 0),
  };
}

export type TitleTabsState = ReturnType<typeof useTitleTabs>;

/**
 * The tab buttons, in the header. Once they scroll away they move up into the top bar (which
 * folds its links into icons), shown by an IntersectionObserver: no work while scrolling.
 */
export function TitleTabBar({ state, anime = false }: { state: TitleTabsState; anime?: boolean }) {
  const [inNav, setInNav] = useState(false);
  const setNavTabs = useSetAtom(navTitleTabsAtom);
  const { barRef, second } = state;

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInNav(!entry.isIntersecting && entry.boundingClientRect.top < 80),
      { rootMargin: `-${NAV_TABS_OFFSET}px 0px 0px 0px` },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [barRef, second]);

  // Keep the top bar's copy in step with the open tab
  useEffect(() => {
    setNavTabs(inNav && second ? { render: () => <TabButtons state={state} size="nav" /> } : null);
  }, [inNav, second, state, setNavTabs]);
  useEffect(() => () => setNavTabs(null), [setNavTabs]);

  if (!second) return null;
  // No tabs in the header: Episodes / Saga are buttons in the actions row. An empty marker tells
  // when the header has scrolled away, to show Overview | Episodes (or Saga) up in the top bar.
  return (
    <div ref={barRef} aria-hidden={true} className="h-px -mb-px">
      {second === "saga" && <SagaDialog state={state} />}
      {second === "episodes" && <EpisodesDialog state={state} anime={anime} />}
    </div>
  );
}

/** The Episodes button in a show's actions row: opens every season in a window. */
export function EpisodesActionButton({ state }: { state: TitleTabsState }) {
  const { t } = useLingui();
  return (
    <button
      type="button"
      onClick={() => state.select("episodes")}
      aria-haspopup="dialog"
      className="border-border/60 hover:border-primary/50 hover:bg-accent/60 flex h-9 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium whitespace-nowrap transition-[background-color,border-color,transform] active:scale-[0.97]"
    >
      <IconListDetails aria-hidden={true} className="size-4" />
      {t`Episodes`}
    </button>
  );
}

/**
 * Every season in a window over the page, like streaming apps: the show and your progress at
 * the top, a row of seasons to pick from, and only that season's episodes scrolling below. It
 * opens at the season and episode you're up to (or the next to air when you're caught up).
 * Nearly full screen on phones; the phone's Back button closes it.
 */
function EpisodesDialog({ state, anime }: { state: TitleTabsState; anime: boolean }) {
  const { t } = useLingui();
  const { titleName, seasons } = useTitleContext();
  const { episodeWatches } = useTitleUserInfo();
  const { episodesOpen, setEpisodesOpen } = state;
  // Your progress through the whole show, one bar segment per season
  const watched = new Set(episodeWatches);
  const segments = seasons
    .filter((season) => season.seasonNumber !== 0 && season.name !== OTHER_EPISODES)
    .map((season) => ({
      id: season.id,
      name: season.name,
      total: season.episodes.length,
      seen: season.episodes.filter((ep) => watched.has(ep.id)).length,
    }))
    .filter((segment) => segment.total > 0);
  const totalEpisodes = segments.reduce((sum, s) => sum + s.total, 0);
  const seenEpisodes = segments.reduce((sum, s) => sum + s.seen, 0);
  const percent = totalEpisodes > 0 ? Math.round((seenEpisodes / totalEpisodes) * 100) : 0;
  return (
    <Dialog open={episodesOpen} onOpenChange={setEpisodesOpen}>
      <DialogContent className="sheet-mobile flex h-[calc(100dvh-2.5rem)] flex-col gap-0 overflow-hidden p-0 max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none sm:h-[calc(100dvh-3rem)] sm:max-w-[min(calc(100%-3rem),70rem)]">
        <div className="border-border/50 shrink-0 border-b px-5 pt-5 pb-3 pe-14">
          <p className="text-muted-foreground text-[0.6875rem] font-semibold tracking-wider uppercase">
            {t`Episodes`}
          </p>
          <DialogTitle className="mt-0.5 truncate text-xl">{titleName}</DialogTitle>
          {totalEpisodes > 0 && (
            <div className="mt-3 space-y-1.5">
              <div className="flex gap-[3px]" aria-hidden={true}>
                {segments.map((s) => (
                  <div
                    key={s.id}
                    title={`${s.name} · ${s.seen}/${s.total}`}
                    className="bg-muted h-1.5 min-w-[3px] flex-1 overflow-hidden rounded-full"
                  >
                    <div
                      className={`h-full rounded-full ${s.seen === s.total ? "bg-primary" : "bg-primary/70"}`}
                      style={{ width: `${(s.seen / s.total) * 100}%` }}
                    />
                  </div>
                ))}
              </div>
              <p className="text-muted-foreground text-xs">
                <span className="text-foreground font-semibold tabular-nums">{seenEpisodes}</span>
                <span className="tabular-nums"> / {totalEpisodes}</span>
                <span className="text-primary ms-2 font-mono font-semibold">{percent}%</span>
              </p>
            </div>
          )}
        </div>
        <div
          data-episodes-scroll=""
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 sm:px-5"
        >
          {episodesOpen && <TitleSeasons anime={anime} layout="picker" />}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** The Saga button in a movie's actions row: progress, a gold trophy once complete. */
export function SagaActionButton({ state }: { state: TitleTabsState }) {
  const { saga, select } = state;
  if (!saga) return null;
  return (
    <button
      type="button"
      onClick={() => select("saga")}
      aria-haspopup="dialog"
      className={`flex h-9 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-[background-color,border-color,transform] active:scale-[0.97] ${
        saga.complete
          ? "border-amber-400/40 bg-amber-400/[0.08] text-amber-200 hover:border-amber-400/70"
          : "border-border/60 hover:border-primary/50 hover:bg-accent/60"
      }`}
    >
      <CollectionTabLabel state={saga} />
    </button>
  );
}

/**
 * Every movie of the saga in a window, the page blurred behind it. The window grows with the
 * saga (up to the screen's height, then its list scrolls) and stays compact for short ones.
 */
function SagaDialog({ state }: { state: TitleTabsState }) {
  const { saga, sagaOpen, setSagaOpen } = state;
  if (!saga) return null;
  return (
    <Dialog open={sagaOpen} onOpenChange={setSagaOpen}>
      <DialogContent className="flex max-h-[calc(100dvh-2.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogTitle className="sr-only">{saga.collection.name}</DialogTitle>
        <div className="min-h-0 overflow-y-auto overscroll-contain">
          <CollectionPanel state={saga} bare={true} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TabButtons({
  state,
  size = "header",
}: {
  state: TitleTabsState;
  /** "nav": smaller, for the top bar. */
  size?: "header" | "nav";
}) {
  const { t } = useLingui();
  const { active, second, saga, select } = state;
  if (!second) return null;
  const buttonClass = (isActive: boolean) =>
    `flex ${size === "nav" ? "h-8 px-2 text-xs sm:px-2.5 sm:text-[0.8125rem]" : "h-[30px] px-3 text-sm"} flex-1 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors focus-visible:ring-primary/50 focus-visible:ring-2 focus-visible:outline-none ${
      isActive
        ? "bg-primary text-primary-foreground shadow-primary/30 shadow-[0_4px_14px_-6px]"
        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
    }`;

  return (
    <div
      role="tablist"
      aria-label={t`Sections`}
      className={`border-border/60 bg-card/70 flex gap-0.5 rounded-lg border p-0.5 ${
        size === "nav" ? "w-auto" : "w-full sm:max-w-lg"
      }`}
    >
      <button
        type="button"
        role="tab"
        aria-selected={active === "overview"}
        onClick={() => select("overview")}
        className={buttonClass(active === "overview")}
      >
        <IconInfoCircle
          aria-hidden={true}
          className={size === "nav" ? "hidden size-4 sm:block" : "size-4"}
        />
        {t`Overview`}
      </button>
      <button
        type="button"
        role="tab"
        // Opens a window: never the selected one (the page stays on the Overview)
        aria-selected={false}
        aria-haspopup="dialog"
        onClick={() => select(second)}
        className={buttonClass(false)}
      >
        {second === "episodes" ? (
          <>
            <IconListDetails
              aria-hidden={true}
              className={size === "nav" ? "hidden size-4 sm:block" : "size-4"}
            />
            {t`Episodes`}
          </>
        ) : (
          saga && <CollectionTabLabel state={saga} />
        )}
      </button>
    </div>
  );
}

/** "Saga 2/3" on the tab, a gold trophy once it's complete. */
function CollectionTabLabel({ state }: { state: NonNullable<TitleTabsState["saga"]> }) {
  const { t } = useLingui();
  return (
    <>
      {state.complete ? (
        <IconTrophy aria-hidden={true} className="size-4 text-amber-300" />
      ) : (
        <IconStack2 aria-hidden={true} className="size-4" />
      )}
      {t`Saga`}
      <span className="font-mono text-xs tabular-nums opacity-75">
        {state.watchedCount}/{state.total}
      </span>
    </>
  );
}

/** The page under the header: always the Overview (Episodes and Saga open in windows). */
export function TitleTabPanels({
  state,
  overview,
}: {
  state: TitleTabsState;
  /** The Overview; it gets a way to open Episodes or Saga (e.g. "Up next" → Episodes). */
  overview: (openTab: (tab: TitleTab) => void) => ReactNode;
}) {
  const { select, panelRef } = state;
  return (
    <div ref={panelRef} className="space-y-6">
      {overview(select)}
    </div>
  );
}
