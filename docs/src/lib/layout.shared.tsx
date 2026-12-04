import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";

import { MediariumLogo } from "@/components/mediarium-logo";

export const gitConfig = {
  user: "jakejarvis",
  repo: "sofa",
  branch: "main",
};

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <>
          <MediariumLogo className="size-6" />
          <span className="font-display text-[17px] leading-none">Mediarium</span>
        </>
      ),
    },
    links: [
      { text: "Docs", url: "/docs" },
      { text: "API", url: "/docs/api" },
    ],
    githubUrl: "https://github.com/Ares-JC/mediarium",
    themeSwitch: { enabled: false },
  };
}
