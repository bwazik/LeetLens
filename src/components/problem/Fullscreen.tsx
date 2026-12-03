"use client";

import { createContext, useContext } from "react";

/** The approach picked on the Solutions tab (?solution=id), or null. */
export const PickedApproachContext = createContext<string | null>(null);

export const FullscreenContext = createContext<{ full: boolean; toggle: () => void }>({
  full: false,
  toggle: () => {},
});

/** LeetCode's expand control: a 24px square, 5px radius, 14px icon at the tab bar's right end. */
export function FullscreenButton() {
  const { full, toggle } = useContext(FullscreenContext);
  const label = full ? "Collapse" : "Expand";
  return (
    <button type="button" className="work__expand" onClick={toggle} aria-label={label} title={label} aria-pressed={full}>
      {full ? (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 3v4a2 2 0 0 1-2 2H3M21 9h-4a2 2 0 0 1-2-2V3M3 15h4a2 2 0 0 1 2 2v4M15 21v-4a2 2 0 0 1 2-2h4" />
        </svg>
      ) : (
        <svg viewBox="0 0 448 512" width="12.25" height="14" fill="currentColor" aria-hidden="true">
          <path d="M136 32c13.3 0 24 10.7 24 24s-10.7 24-24 24H48v88c0 13.3-10.7 24-24 24s-24-10.7-24-24V56C0 42.7 10.7 32 24 32H136zM0 344c0-13.3 10.7-24 24-24s24 10.7 24 24v88h88c13.3 0 24 10.7 24 24s-10.7 24-24 24H24c-13.3 0-24-10.7-24-24V344zM424 32c13.3 0 24 10.7 24 24V168c0 13.3-10.7 24-24 24s-24-10.7-24-24V80H312c-13.3 0-24-10.7-24-24s10.7-24 24-24H424zM400 344c0-13.3 10.7-24 24-24s24 10.7 24 24V456c0 13.3-10.7 24-24 24H312c-13.3 0-24-10.7-24-24s10.7-24 24-24h88V344z" />
        </svg>
      )}
    </button>
  );
}
