"use client";

import { createContext } from "react";

/**
 * How the right rail's two stacked panels share its height: the first panel's
 * share, 0.15 to 0.85, or null for the stylesheet's default. It lives above the
 * player, so a step, a case or an approach switch (each remounts the player)
 * keeps the size the reader dragged to.
 */
export const RailSplitContext = createContext<{
  split: number | null;
  setSplit: (next: number | null) => void;
}>({ split: null, setSplit: () => {} });
