import { getThemeCssProperties } from "@/lib/theme";
import type { AvailabilityOffer, CastMember, ResolvedTitle, Season } from "@mediarium/api/schemas";

import { TitleActions } from "./title-actions";
import { TitleAvailability } from "./title-availability";
import { TitleCast } from "./title-cast";
import { TitleHero } from "./title-hero";
import { TitleKeyboardShortcuts } from "./title-keyboard-shortcuts";
import { TitleProvider } from "./title-provider";
import { TitleRecommendations } from "./title-recommendations";
import { TitleSeasons } from "./title-seasons";
import { TitleTheme } from "./title-theme";

export interface TitleDetailData {
  title: ResolvedTitle;
  seasons: Season[];
  availability: AvailabilityOffer[];
  cast: CastMember[];
}

/** A title's page body; used by the /titles/$id route and by the phone sheet. */
export function TitleDetailContent({
  data,
  shortcuts = true,
}: {
  data: TitleDetailData;
  /** Keyboard shortcuts (Escape goes back etc.); off inside the sheet, which handles its own. */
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

        {title.type === "tv" && seasons.length > 0 && <TitleSeasons anime={isAnimeTitle(title)} />}

        <TitleCast cast={cast} titleType={title.type} />

        {shortcuts && <TitleKeyboardShortcuts />}
      </TitleProvider>

      <TitleRecommendations titleId={title.id} />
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
