import { useLingui } from "@lingui/react/macro";
import { IconInfoCircle, IconListDetails } from "@tabler/icons-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { CollectionPanel, CollectionTabLabel, useCollection } from "./title-collection";
import { useTitleContext } from "./title-context";
import { TitleSeasons } from "./title-seasons";

export type TitleTab = "overview" | "episodes" | "saga";

export function parseTitleTab(value: unknown): TitleTab | undefined {
  return value === "overview" || value === "episodes" || value === "saga" ? value : undefined;
}

/** Extra season holding episodes an alternative ordering skipped (named by the server). */
const OTHER_EPISODES = "Other episodes";

/**
 * Which tab is open: Overview | Episodes for shows, Overview | Saga for movies in a saga, or
 * Overview alone. Shared by the buttons (in the header, next to the poster) and the content
 * below.
 */
export function useTitleTabs({
  tab: requested,
  onTabChange,
}: {
  tab?: TitleTab;
  onTabChange?: (tab: TitleTab) => void;
}) {
  const { titleType, seasons } = useTitleContext();
  const saga = useCollection();
  const panelRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [localTab, setLocalTab] = useState<TitleTab | undefined>(requested);
  const wanted = onTabChange ? requested : localTab;

  const hasEpisodes = titleType === "tv" && seasons.length > 0;
  const second: TitleTab | null = hasEpisodes ? "episodes" : saga ? "saga" : null;
  const active: TitleTab = second && wanted === second ? wanted : "overview";

  const regular = seasons.filter(
    (season) => season.seasonNumber !== 0 && season.name !== OTHER_EPISODES,
  );

  function select(next: TitleTab) {
    if (next === active) return;
    if (onTabChange) onTabChange(next);
    else setLocalTab(next);
    const bar = barRef.current;
    // Only when the buttons in the header are scrolled away: Overview goes back to the top of
    // the page; Episodes and Saga start right under the floating buttons
    if (!bar || bar.getBoundingClientRect().bottom > 0) return;
    if (next === "overview") window.scrollTo({ top: 0, behavior: "smooth" });
    else panelRef.current?.scrollIntoView({ block: "start" });
  }

  return {
    active,
    second,
    saga,
    select,
    panelRef,
    barRef,
    seasonCount: regular.length,
    episodeCount: regular.reduce((sum, season) => sum + season.episodes.length, 0),
  };
}

export type TitleTabsState = ReturnType<typeof useTitleTabs>;

/**
 * The tab buttons, in the header. Once they scroll away, a copy floats under the top bar (shown
 * by an IntersectionObserver and a CSS transition: no work while scrolling).
 */
export function TitleTabBar({ state }: { state: TitleTabsState }) {
  const [floating, setFloating] = useState(false);
  const { barRef, second } = state;

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setFloating(!entry.isIntersecting && entry.boundingClientRect.top < 80),
      { rootMargin: "-56px 0px 0px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [barRef, second]);

  if (!second) return null;
  return (
    <>
      <div ref={barRef}>
        <TabButtons state={state} />
      </div>
      {createPortal(
      <div
        aria-hidden={!floating}
        className={`fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] z-40 transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none ${
          floating ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-3 opacity-0"
        }`}
      >
        <div className="bg-background/85 border-border/40 border-b backdrop-blur-xl">
          <div className="mx-auto max-w-6xl px-4 py-2 sm:px-6 xl:max-w-7xl 2xl:max-w-[110rem]">
            <TabButtons state={state} tabbable={floating} />
          </div>
        </div>
      </div>,
        document.body,
      )}
    </>
  );
}

function TabButtons({ state, tabbable = true }: { state: TitleTabsState; tabbable?: boolean }) {
  const { t } = useLingui();
  const { active, second, saga, select, seasonCount, episodeCount } = state;
  if (!second) return null;
  const buttonClass = (isActive: boolean) =>
    `flex h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-primary/50 focus-visible:ring-2 focus-visible:outline-none ${
      isActive
        ? "bg-primary text-primary-foreground shadow-primary/30 shadow-[0_4px_14px_-6px]"
        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
    }`;

  return (
    <div
      role="tablist"
      aria-label={t`Sections`}
      className="border-border/60 bg-card/70 flex w-full gap-1 rounded-xl border p-1 sm:max-w-lg"
    >
      <button
        type="button"
        role="tab"
        tabIndex={tabbable ? 0 : -1}
        aria-selected={active === "overview"}
        onClick={() => select("overview")}
        className={buttonClass(active === "overview")}
      >
        <IconInfoCircle aria-hidden={true} className="size-4" />
        {t`Overview`}
      </button>
      <button
        type="button"
        role="tab"
        tabIndex={tabbable ? 0 : -1}
        aria-selected={active === second}
        onClick={() => select(second)}
        className={buttonClass(active === second)}
      >
        {second === "episodes" ? (
          <>
            <IconListDetails aria-hidden={true} className="size-4" />
            {t`Episodes`}
            <span className="hidden font-mono text-xs font-medium tabular-nums opacity-75 min-[400px]:inline">
              {t`${seasonCount} S · ${episodeCount} EP`}
            </span>
          </>
        ) : (
          saga && <CollectionTabLabel state={saga} />
        )}
      </button>
    </div>
  );
}

/** What the open tab shows, under the header. */
export function TitleTabPanels({
  state,
  anime,
  overview,
}: {
  state: TitleTabsState;
  anime: boolean;
  /** The Overview tab; it gets a way to switch tabs (e.g. "Up next" → Episodes). */
  overview: (openTab: (tab: TitleTab) => void) => ReactNode;
}) {
  const { active, saga, select, panelRef } = state;
  return (
    <div
      ref={panelRef}
      role="tabpanel"
      className="scroll-mt-[calc(3.5rem+4.5rem+env(safe-area-inset-top))] space-y-6"
    >
      {active === "overview" && overview(select)}
      {active === "episodes" && <TitleSeasons anime={anime} />}
      {active === "saga" && saga && <CollectionPanel state={saga} />}
    </div>
  );
}
