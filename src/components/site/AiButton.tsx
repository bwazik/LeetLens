"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The AI button. There is no AI feature behind it yet, so a click only says so
 * instead of pretending to do something.
 */
export function AiButton({
  variant = "text",
  panelOpen,
  onPanelToggle,
}: {
  variant?: "text" | "icon";
  panelOpen?: boolean;
  onPanelToggle?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <span className={variant === "icon" ? "ai ai--icon" : "ai"} ref={box}>
      {variant === "icon" ? (
        <button type="button" className={panelOpen ? "ai__icon ai__icon--on" : "ai__icon"} aria-label="AI" title="AI" aria-pressed={panelOpen ?? false} onClick={() => (onPanelToggle ? onPanelToggle() : setOpen((v) => !v))}>
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="ai-sparkle" x1="0.5" y1="3" x2="28" y2="15.5" gradientUnits="userSpaceOnUse">
                <stop stopColor="#AF52DE" />
                <stop offset="1" stopColor="#007AFF" />
              </linearGradient>
            </defs>
            <path fill="url(#ai-sparkle)" d="M10.2188 2.6875L12 2L12.6562 0.25C12.6875 0.09375 12.8438 0 13 0C13.125 0 13.2812 0.09375 13.3125 0.25L14 2L15.75 2.6875C15.9062 2.71875 16 2.875 16 3C16 3.15625 15.9062 3.3125 15.75 3.34375L14 4L13.3125 5.78125C13.2812 5.90625 13.125 6 13 6C12.8438 6 12.6875 5.90625 12.6562 5.78125L12 4L10.2188 3.34375C10.0938 3.3125 10 3.15625 10 3C10 2.875 10.0938 2.71875 10.2188 2.6875ZM6.40625 2.3125L8.03125 5.875L11.5938 7.5C11.7812 7.59375 11.9062 7.78125 11.9062 7.96875C11.9062 8.15625 11.7812 8.34375 11.5938 8.40625L8.03125 10.0625L6.40625 13.625C6.3125 13.8125 6.125 13.9375 5.9375 13.9375C5.75 13.9375 5.5625 13.8125 5.5 13.625L3.84375 10.0625L0.28125 8.4375C0.09375 8.34375 0 8.15625 0 7.96875C0 7.78125 0.09375 7.59375 0.28125 7.5L3.84375 5.875L5.5 2.3125C5.5625 2.125 5.75 2 5.9375 2C6.125 2 6.3125 2.125 6.40625 2.3125ZM12 12L12.6562 10.25C12.6875 10.0938 12.8438 10 13 10C13.125 10 13.2812 10.0938 13.3125 10.25L14 12L15.75 12.6875C15.9062 12.7188 16 12.875 16 13C16 13.1562 15.9062 13.3125 15.75 13.3438L14 14L13.3125 15.7812C13.2812 15.9062 13.125 16 13 16C12.8438 16 12.6875 15.9062 12.6562 15.7812L12 14L10.2188 13.3438C10.0938 13.3125 10 13.1562 10 13C10 12.875 10.0938 12.7188 10.2188 12.6875L12 12Z" />
          </svg>
        </button>
      ) : (
      <button type="button" className="work__ai" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
        </svg>
        AI
      </button>
      )}
      {open ? (
        <span className="ai__pop" role="status">
          AI help is not available yet.
        </span>
      ) : null}
    </span>
  );
}
