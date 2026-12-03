"use client";

import { FullscreenButton } from "@/components/problem/Fullscreen";
import { useState } from "react";
import { displaySource, tokenize } from "@/lib/highlight";

export interface SolutionData {
  id: string;
  label: string;
  summary: string;
  source: string;
  language: string;
}

/**
 * One solution in the right card: tab bar, title, the real summary, and the
 * source in a code box laid out like LeetCode's editor (toolbar row, gutter,
 * 13px/18px monospace). Only real things are drawn: the language is the one the
 * source is written in, and the footer counts the lines it shows.
 */
export function SolutionView({ solution }: { solution: SolutionData }) {
  const [copied, setCopied] = useState(false);
  const code = displaySource(solution.source);
  const lines = code.split("\n");
  const tokens = tokenize(code);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the button just does nothing */
    }
  }

  return (
    <div className="work__card work__card--top sv">
      <div className="work__tabs work__tabs--solo">
        <span className="work__tab work__tab--on">
          <svg className="work__tabicon work__tabicon--solutions" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2" />
            <path d="M8.5 2h7" />
          </svg>
          Solution
        </span>
        <FullscreenButton />
      </div>
      <div className="sv__scroll">
        <div className="sv__editor">
          <div className="sv__toolbar">
            <label className="sv__lang">
              <select aria-label="Language" value={solution.language} onChange={() => {}}>
                <option>{solution.language}</option>
              </select>
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </label>
            <span className="sv__spacer" />
            <button type="button" className="sv__copy" onClick={copy} aria-label="Copy code">
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <div className="sv__code">
            <div className="sv__gutter" aria-hidden="true">
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <pre className="sv__pre">
              <code>
                {tokens.map((t, i) => (
                  <span key={i} className={`tk tk--${t.kind}`}>
                    {t.text}
                  </span>
                ))}
              </code>
            </pre>
          </div>
          <div className="sv__status">
            <span>{solution.language}</span>
            <span>{lines.length} lines</span>
          </div>
        </div>
      </div>
    </div>
  );
}
