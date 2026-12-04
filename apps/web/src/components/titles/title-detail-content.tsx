import { ExpandableText } from "@/components/expandable-text";
import { getThemeCssProperties } from "@/lib/theme";
import type { AvailabilityOffer, CastMember, ResolvedTitle, Season } from "@mediarium/api/schemas";

import { TitleActions } from "./title-actions";
import { TitleAvailability } from "./title-availability";
import { TitleHero } from "./title-hero";
import { TitleKeyboardShortcuts } from "./title-keyboard-shortcuts";
import { TitleOverview, TitleTagline } from "./title-overview";
import { TitleProvider } from "./title-provider";
import { type TitleTab, TitleTabs } from "./title-tabs";
import { TitleTheme } from "./title-theme";

export interface TitleDetailData {
  title: ResolvedTitle;
  seasons: Season[];
  availability: AvailabilityOffer[];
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
  onTabChange?: (tab: TitleTab) => void;
  /** Keyboard shortcuts (Escape goes back etc.). */
  shortcuts?: boolean;
}) {
  const { title, seasons, availability, cast } = data;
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
        {/* The header keeps the essentials (poster, title, buttons); the synopsis and where to
            watch open the Overview tab, like a summary */}
        <TitleHero
          title={title}
          trailerVideoKey={title.trailerVideoKey}
          actions={<TitleActions />}
          hideSynopsis={true}
        />

        <TitleTabs
          tab={tab}
          onTabChange={onTabChange}
          anime={isAnimeTitle(title)}
          overview={(openTab) => (
            <TitleOverview
              title={title}
              cast={cast}
              openTab={openTab}
              about={
                <>
                  <TitleTagline titleId={title.id} />
                  {title.overview && <ExpandableText text={title.overview} />}
                  <TitleAvailability availability={availability} />
                </>
              }
            />
          )}
        />

        {shortcuts && <TitleKeyboardShortcuts />}
      </TitleProvider>
    </div>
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
