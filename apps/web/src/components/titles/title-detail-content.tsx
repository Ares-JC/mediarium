import { getThemeCssProperties } from "@/lib/theme";
import type { AvailabilityOffer, CastMember, ResolvedTitle, Season } from "@mediarium/api/schemas";

import { TitleActions } from "./title-actions";
import { TitleAvailability } from "./title-availability";
import { TitleCast } from "./title-cast";
import { TitleHero } from "./title-hero";
import { TitleKeyboardShortcuts } from "./title-keyboard-shortcuts";
import { TitleProvider } from "./title-provider";
import { TitleRecommendations } from "./title-recommendations";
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
        <TitleHero title={title} trailerVideoKey={title.trailerVideoKey} actions={<TitleActions />}>
          <TitleAvailability availability={availability} />
        </TitleHero>

        <TitleTabs
          tab={tab}
          onTabChange={onTabChange}
          anime={isAnimeTitle(title)}
          overview={
            <>
              <TitleCast cast={cast} titleType={title.type} />
              <TitleRecommendations titleId={title.id} />
            </>
          }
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
