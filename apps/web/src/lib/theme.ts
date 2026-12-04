import type { ColorPalette } from "@mediarium/api/schemas";
import { hexToRelativeLuminance } from "@mediarium/api/utils";

export { hexToRelativeLuminance } from "@mediarium/api/utils";

export function getThemeCssProperties(palette: ColorPalette | null): React.CSSProperties {
  const color = palette?.vibrant;
  if (!color) return {};

  const luminance = hexToRelativeLuminance(color);
  const foreground =
    luminance > 0.3
      ? "oklch(0.157 0.019 294)" // dark (current --primary-foreground)
      : "oklch(0.952 0.014 304)"; // light (current --foreground)

  return {
    "--primary": color,
    "--ring": color,
    "--primary-foreground": foreground,
    "--status-watching": color,
  } as React.CSSProperties;
}
