import { useLingui } from "@lingui/react/macro";
import { IconInfoCircle, IconListDetails } from "@tabler/icons-react";
import { type ReactNode, useRef, useState } from "react";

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
 * The two buttons under the title's header: Overview | Episodes for shows, Overview | Saga for
 * movies that belong to a saga. They stick under the top bar while scrolling. Titles with nothing
 * but an overview show it without buttons.
 */
export function TitleTabs({
  tab: requested,
  onTabChange,
  anime,
  overview,
}: {
  tab?: TitleTab;
  onTabChange?: (tab: TitleTab) => void;
  anime: boolean;
  /** The Overview tab; as a function it gets a way to switch tabs (e.g. "Up next" → Episodes). */
  overview: ReactNode | ((openTab: (tab: TitleTab) => void) => ReactNode);
}) {
  const { t } = useLingui();
  const { titleType, seasons } = useTitleContext();
  const saga = useCollection();
  const anchorRef = useRef<HTMLDivElement>(null);
  const [localTab, setLocalTab] = useState<TitleTab | undefined>(requested);
  const wanted = onTabChange ? requested : localTab;

  const hasEpisodes = titleType === "tv" && seasons.length > 0;
  const second: TitleTab | null = hasEpisodes ? "episodes" : saga ? "saga" : null;
  const active: TitleTab = wanted && wanted === second ? wanted : "overview";

  const renderOverview = (openTab?: (tab: TitleTab) => void) =>
    typeof overview === "function" ? overview(openTab ?? (() => {})) : overview;
  if (!second) return <div className="space-y-6">{renderOverview()}</div>;

  const regular = seasons.filter(
    (season) => season.seasonNumber !== 0 && season.name !== OTHER_EPISODES,
  );
  const seasonCount = regular.length;
  const episodeCount = regular.reduce((sum, season) => sum + season.episodes.length, 0);

  function select(next: TitleTab) {
    if (next === active) return;
    if (onTabChange) onTabChange(next);
    else setLocalTab(next);
    const anchor = anchorRef.current;
    if (!anchor || anchor.getBoundingClientRect().top >= 0) return;
    // Scrolled past the buttons. Overview goes back to the top of the page (poster, title,
    // buttons); Episodes and Saga start right under the buttons.
    if (next === "overview") window.scrollTo({ top: 0, behavior: "smooth" });
    else anchor.scrollIntoView({ block: "start" });
  }

  const buttonClass = (isActive: boolean) =>
    `flex h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:ring-primary/50 focus-visible:ring-2 focus-visible:outline-none ${
      isActive
        ? "bg-primary text-primary-foreground shadow-primary/30 shadow-[0_4px_14px_-6px]"
        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
    }`;

  return (
    <div className="space-y-6">
      <div ref={anchorRef} className="scroll-mt-[calc(3.5rem+env(safe-area-inset-top))]" />
      <div className="bg-background/85 sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-30 -mx-4 px-4 py-2 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div
          role="tablist"
          aria-label={t`Sections`}
          className="border-border/60 bg-card/70 flex w-full gap-1 rounded-xl border p-1 sm:max-w-lg"
        >
          <button
            type="button"
            role="tab"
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
            aria-selected={active === second}
            onClick={() => select(second)}
            className={buttonClass(active === second)}
          >
            {second === "episodes" ? (
              <>
                <IconListDetails aria-hidden={true} className="size-4" />
                {t`Episodes`}
                <span className="hidden font-mono text-xs font-medium whitespace-nowrap tabular-nums opacity-75 min-[400px]:inline">
                  {t`${seasonCount} S · ${episodeCount} EP`}
                </span>
              </>
            ) : (
              saga && <CollectionTabLabel state={saga} />
            )}
          </button>
        </div>
      </div>

      <div role="tabpanel" className="space-y-6">
        {active === "overview" && renderOverview(select)}
        {active === "episodes" && <TitleSeasons anime={anime} />}
        {active === "saga" && saga && <CollectionPanel state={saga} />}
      </div>
    </div>
  );
}
