import { useLingui } from "@lingui/react/macro";
import { IconChevronDown } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useAtomValue } from "jotai";
import { useState } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { kindPillAtom } from "@/lib/atoms/kind-pill";
import { isMediaKind } from "@/lib/discover-kinds";

import { rememberKind, useKindPills } from "./discover-pills";

/**
 * The page's type pills, folded into the top bar once they scroll away: one small pill with the
 * active type (Movies ▾) that opens a menu with the others, on hover or tap. Slides in and out
 * with a CSS transition only (no scroll work in JavaScript).
 */
export function NavKindPill() {
  const { t } = useLingui();
  const state = useAtomValue(kindPillAtom);
  const navigate = useNavigate();
  const pills = useKindPills();
  // Keep showing the last type while it fades out
  const [shown, setShown] = useState(state);
  if (state && state !== shown) setShown(state);
  const visible = state != null;
  if (!shown) return null;

  const active = pills.find((p) => p.kind === shown.kind) ?? pills[0];
  const activeLabel = active.label;
  const ActiveIcon = active.icon;

  return (
    <div
      aria-hidden={!visible}
      className={`transition-[opacity,translate,scale] duration-300 ease-out motion-reduce:transition-none ${
        visible
          ? "translate-y-0 scale-100 opacity-100"
          : "pointer-events-none -translate-y-2 scale-95 opacity-0"
      }`}
    >
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          openOnHover={true}
          delay={80}
          disabled={!visible}
          aria-label={t`Content type: ${activeLabel}`}
          render={
            <button
              type="button"
              aria-label={t`Content type: ${activeLabel}`}
              tabIndex={visible ? 0 : -1}
              className="bg-primary text-primary-foreground shadow-primary/30 flex h-9 items-center gap-1.5 rounded-full ps-3 pe-2.5 text-sm font-semibold shadow-[0_4px_14px_-6px] transition-colors hover:brightness-110"
            />
          }
        >
          <ActiveIcon aria-hidden={true} className="size-4" />
          {active.label}
          <IconChevronDown aria-hidden={true} className="size-3.5 opacity-80" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" sideOffset={8} className="w-52 p-1.5">
          {pills.map(({ kind, label, icon: Icon }) => {
            const current = kind === shown.kind;
            return (
              <DropdownMenuItem
                key={kind}
                onClick={() => {
                  rememberKind(shown.page, kind);
                  if (shown.page === "discover") {
                    void navigate({ to: "/discover", search: { type: kind } });
                  } else {
                    void navigate({ to: "/following", search: { type: kind } });
                  }
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`flex h-10 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-[0.9375rem] ${
                  current ? "text-primary font-semibold" : ""
                }`}
              >
                <Icon aria-hidden={true} className="size-4.5" />
                <span className="flex-1">{label}</span>
                {!isMediaKind(kind) && (
                  <span className="bg-highlight/15 text-highlight rounded-md px-1.5 py-0.5 font-mono text-[0.5625rem] font-semibold tracking-wider uppercase">
                    {t`Soon`}
                  </span>
                )}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
