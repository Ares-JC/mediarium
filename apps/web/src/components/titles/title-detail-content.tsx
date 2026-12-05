import { ExpandableText } from "@/components/expandable-text";
import { getThemeCssProperties } from "@/lib/theme";
import type { AvailabilityOffer, CastMember, ResolvedTitle, Season } from "@mediarium/api/schemas";

import { NextEpisodeAction } from "./next-episode-action";
import { TitleActions } from "./title-actions";
import { TitleAvailability } from "./title-availability";
import { TitleHero } from "./title-hero";
import { TitleKeyboardShortcuts } from "./title-keyboard-shortcuts";
import { TitleOverview, TitleTagline } from "./title-overview";
import { TitleProvider } from "./title-provider";
import {
  EpisodesActionButton,
  SagaActionButton,
  type TitleTab,
  TitleTabBar,
  TitleTabPanels,
  useTitleTabs,
} from "./title-tabs";
import { TitleTheme } from "./title-theme";

export interface TitleDetailData {
  title: ResolvedTitle;
  seasons: Season[];
  availability: AvailabilityOffer[];
  availabilityRegion?: string;
  cast: CastMember[];
}

/** A title's page body; used by the /titles/$id route. */
export function TitleDetailContent({
  data,
  tab,
  onTabChange,
  shortcuts = true,
}: {
  data: TitleDetailData;
  /** Open tab (from the address); unset opens Overview. */
  tab?: TitleTab;
  onTabChange?: (tab: TitleTab, options?: { push?: boolean }) => void;
  /** Keyboard shortcuts (Escape goes back etc.). */
  shortcuts?: boolean;
}) {
  const { title, seasons } = data;
  const themeStyle = getThemeCssProperties(title.colorPalette);

  return (
    <div className="relative space-y-6" style={themeStyle}>
      <TitleTheme style={themeStyle as Record<string, string>} />
      <TitleProvider
        key={title.id}
        titleId={title.id}
        titleType={title.type}
        titleName={title.title}
        seasons={seasons}
      >
        <TitleBody data={data} tab={tab} onTabChange={onTabChange} />

        {shortcuts && <TitleKeyboardShortcuts />}
      </TitleProvider>
    </div>
  );
}

/**
 * Header and tabs. The header keeps the essentials (poster, title, buttons, where to watch) with
 * the tab buttons level with the poster's bottom; the tagline and synopsis open the Overview tab,
 * like a summary.
 */
function TitleBody({
  data: { title, availability, availabilityRegion, cast },
  tab,
  onTabChange,
}: {
  data: TitleDetailData;
  tab?: TitleTab;
  onTabChange?: (tab: TitleTab, options?: { push?: boolean }) => void;
}) {
  const tabs = useTitleTabs({ tab, onTabChange });
  return (
    <>
      <TitleHero
        title={title}
        trailerVideoKey={title.trailerVideoKey}
        actions={
          <TitleActions
            title={title}
            next={tabs.second === "episodes" ? <NextEpisodeAction /> : undefined}
            saga={
              tabs.second === "saga" ? (
                <SagaActionButton state={tabs} />
              ) : tabs.second === "episodes" ? (
                <EpisodesActionButton state={tabs} />
              ) : undefined
            }
          />
        }
        hideSynopsis={true}
        tabs={<TitleTabBar state={tabs} anime={isAnimeTitle(title)} />}

      >
        <TitleAvailability
          availability={availability}
          region={availabilityRegion}
          titleId={title.id}
        />
      </TitleHero>

      <TitleTabPanels
        state={tabs}
        overview={(openTab) => (
          <TitleOverview
            title={title}
            cast={cast}
            openTab={openTab}
            about={
              <>
                <TitleTagline titleId={title.id} />
                {title.overview && <ExpandableText text={title.overview} />}
              </>
            }
          />
        )}
      />
    </>
  );
}

/** Genre names are saved in the metadata language: "Animation", "Animación"… */
const ANIMATION_GENRES = new Set(["animation", "animación", "animação", "animazione", "anime"]);

/** Japanese animation: Animation genre plus Japanese original language. */
function isAnimeTitle(title: ResolvedTitle) {
  return (
    title.originalLanguage === "ja" &&
    title.genres.some((genre) => ANIMATION_GENRES.has(genre.trim().toLowerCase()))
  );
}
