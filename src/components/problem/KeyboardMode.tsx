"use client";

import { createContext, useContext } from "react";

/**
 * The keyboard-stepping mode: the bottom controls row gives way to a strip that
 * shows the keys, and the drawing takes the room the row leaves. The CaseWorkbench
 * owns the state, so the mode stays on while the reader moves between steps and
 * cases, and the Player reads it to swap its controls.
 */
export const KeyboardModeContext = createContext<{ keys: boolean; toggle: () => void }>({
  keys: false,
  toggle: () => {},
});

/** The keyboard-mode control, a sibling of the expand control: a 24px square with a keyboard glyph. */
export function KeyboardModeButton() {
  const { keys, toggle } = useContext(KeyboardModeContext);
  const label = keys ? "Leave keyboard mode" : "Keyboard mode";
  return (
    <button
      type="button"
      className={keys ? "work__expand work__expand--on" : "work__expand"}
      onClick={toggle}
      aria-label={label}
      title={keys ? "Leave keyboard mode (Esc)" : "Keyboard mode"}
      aria-pressed={keys}
    >
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
      </svg>
    </button>
  );
}
