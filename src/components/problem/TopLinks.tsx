"use client";

import { useState } from "react";

/**
 * Copy link and Open on LeetCode, in the top bar beside the AI button. They use
 * the AI button's own box (32px, 5px radius, 14px/500) so the bar reads as one row.
 */
export function TopLinks({ url }: { url: string | null }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <button type="button" className="ai__icon top-link" onClick={copy}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" />
          <path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" />
        </svg>
        <span className="top-link__label">{copied ? "Copied" : "Copy link"}</span>
      </button>
      {url ? (
        <a className="ai__icon top-link" href={url} rel="noreferrer" target="_blank">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
          </svg>
          <span className="top-link__label">Open on LeetCode</span>
        </a>
      ) : null}
    </>
  );
}
