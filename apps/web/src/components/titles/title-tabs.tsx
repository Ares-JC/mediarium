import { useLingui } from "@lingui/react/macro";
import {
  IconChevronRight,
  IconInfoCircle,
  IconListDetails,
  IconStack2,
  IconTrophy,
} from "@tabler/icons-react";
import { useSetAtom } from "jotai";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { navTitleTabsAtom } from "@/lib/atoms/title-tabs";

import { CollectionPanel, useCollection } from "./title-collection";
import { useTitleContext } from "./title-context";
import { TitleSeasons } from "./title-seasons";

export type TitleTab = "overview" | "episodes" | "saga";

export function parseTitleTab(value: unknown): TitleTab | undefined {
  return value === "overview" || value === "episodes" || value === "saga" ? value : undefined;
}

/** Extra season holding episodes an alternative ordering skipped (named by the server). */
const OTHER_EPISODES = "Other episodes";

/**
 * Which tab is open: Overview | Episodes for shows, or Overview alone. A movie in a saga gets a
 * Saga button instead, which opens the saga in a window over the page (a short list to look at,
 * not a long one to work through). Shared by the buttons (in the header, next to the poster) and
 * the content below.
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
  const second: TitleTab | null = hasEpisodes ? "episodes" : null;
  const active: TitleTab = second && wanted === second ? wanted : "overview";
  // The saga window; an address ending in ?tab=saga opens it
  const [sagaOpen, setSagaOpenState] = useState(requested === "saga");
  function setSagaOpen(open: boolean) {
    setSagaOpenState(open);
    if (!open && wanted === "saga") {
      if (onTabChange) onTabChange("overview");
      else setLocalTab("overview");
    }
  }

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
    sagaOpen: sagaOpen && saga != null,
    setSagaOpen,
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
export function TitleTabBar({ state }: { state: TitleTabsState }) {
  const [inNav, setInNav] = useState(false);
  const setNavTabs = useSetAtom(navTitleTabsAtom);
  const { barRef, second } = state;

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInNav(!entry.isIntersecting && entry.boundingClientRect.top < 80),
      { rootMargin: "-56px 0px 0px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [barRef, second]);

  // Keep the top bar's copy in step with the open tab
  useEffect(() => {
    setNavTabs(inNav && second ? { render: () => <TabButtons state={state} size="nav" /> } : null);
  }, [inNav, second, state, setNavTabs]);
  useEffect(() => () => setNavTabs(null), [setNavTabs]);

  if (!second) return state.saga ? <SagaButton state={state} /> : null;
  return (
    <div ref={barRef}>
      <TabButtons state={state} />
    </div>
  );
}

/**
 * A movie's saga: a button where the tabs would be (the saga's name and progress, a gold trophy
 * once complete) that opens every movie of the saga in a window, the page blurred behind it.
 */
function SagaButton({ state }: { state: TitleTabsState }) {
  const { t } = useLingui();
  const { saga, sagaOpen, setSagaOpen } = state;
  if (!saga) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setSagaOpen(true)}
        aria-haspopup="dialog"
        className={`group flex h-11 w-full items-center gap-3 rounded-xl border px-3 text-start transition-[background-color,border-color,box-shadow] sm:max-w-lg ${
          saga.complete
            ? "border-amber-400/35 bg-amber-400/[0.07] hover:border-amber-400/60 hover:shadow-[0_0_22px_-8px] hover:shadow-amber-400/60"
            : "border-border/60 bg-card/70 hover:border-primary/50 hover:bg-card"
        }`}
      >
        <span
          className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${
            saga.complete ? "bg-amber-400/15 text-amber-300" : "bg-primary/15 text-primary"
          }`}
        >
          {saga.complete ? (
            <IconTrophy aria-hidden={true} className="size-4" />
          ) : (
            <IconStack2 aria-hidden={true} className="size-4" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-muted-foreground block text-[0.6875rem] leading-tight font-medium tracking-wider uppercase">
            {t`Saga`}
          </span>
          <span className="block truncate text-sm leading-tight font-semibold">
            {saga.collection.name}
          </span>
        </span>
        <span className="text-muted-foreground font-mono text-xs tabular-nums">
          {saga.watchedCount}/{saga.total}
        </span>
        <IconChevronRight
          aria-hidden={true}
          className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
        />
      </button>

      <Dialog open={sagaOpen} onOpenChange={setSagaOpen}>
        <DialogContent className="flex max-h-[min(85dvh,52rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
          <DialogTitle className="sr-only">{saga.collection.name}</DialogTitle>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <CollectionPanel state={saga} bare={true} />
          </div>
        </DialogContent>
      </Dialog>
    </>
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
  const { active, second, select, seasonCount, episodeCount } = state;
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
        aria-selected={active === second}
        onClick={() => select(second)}
        className={buttonClass(active === second)}
      >
        {second === "episodes" && (
          <>
            <IconListDetails
              aria-hidden={true}
              className={size === "nav" ? "hidden size-4 sm:block" : "size-4"}
            />
            {t`Episodes`}
            <span
              className={`hidden font-mono text-xs font-medium tabular-nums opacity-75 ${
                size === "nav" ? "lg:inline" : "min-[400px]:inline"
              }`}
            >
              {t`${seasonCount} S · ${episodeCount} EP`}
            </span>
          </>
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
  const { active, select, panelRef } = state;
  return (
    <div
      ref={panelRef}
      role="tabpanel"
      // At least a screen tall: switching to a short tab while scrolled down keeps the
      // page where it is (its start under the top bar, the buttons still up there) instead of
      // jumping back to the header because the page got shorter
      className="min-h-[calc(100dvh-5rem)] scroll-mt-[calc(4.5rem+env(safe-area-inset-top))] space-y-6"
    >
      {active === "overview" && overview(select)}
      {active === "episodes" && <TitleSeasons anime={anime} />}
    </div>
  );
}
