import { atom } from "jotai";
import type { ReactNode } from "react";

/**
 * Set while a title page's Overview | Episodes buttons are scrolled out of view: the top bar then
 * shows them (as a small menu) and folds its own links into icons. Null otherwise.
 */
export const navTitleTabsAtom = atom<{ render: () => ReactNode } | null>(null);
