"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

export interface WorkbenchTab {
  segment: string;
  label: string;
}

/**
 * The problem page shell, laid out like leetcode.com's: a 40px bar across the
 * top, then two panes split by a divider the reader can drag.
 *
 * The numbers come from their page at 1920 wide: 40px bar with a 1px hairline
 * under it, tabs 14px/500 at a 36px gap, panes split down the middle.
 */
export function Workbench({
  slug,
  tabs,
  prevSlug,
  nextSlug,
  randomSlug,
  left,
  right,
  caseTrace,
}: {
  slug: string;
  tabs: readonly WorkbenchTab[];
  prevSlug: string | null;
  nextSlug: string | null;
  randomSlug: string | null;
  left: React.ReactNode;
  right: React.ReactNode;
  caseTrace: boolean[];
}) {
  const pathname = usePathname();
  const split = useRef<HTMLDivElement | null>(null);
  const [leftPct, setLeftPct] = useState(50);
  // Admin-only controls stay out of the markup until the session says otherwise.
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/me")
      .then((response) => (response.ok ? response.json() : { admin: false }))
      .then((data) => {
        if (alive) setIsAdmin(Boolean(data.admin));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const drag = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const box = split.current?.getBoundingClientRect();
    if (!box) return;
    const move = (clientX: number) => {
      const pct = ((clientX - box.left) / box.width) * 100;
      setLeftPct(Math.min(72, Math.max(28, pct)));
    };
    move(event.clientX);
    const onMove = (e: PointerEvent) => move(e.clientX);
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }, []);

  return (
    <div className="work" data-cases={caseTrace.map((ok) => (ok ? 1 : 0)).join("")}>
      <div className="work__bar">
        <Link href="/" className="work__list">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h10" />
          </svg>
          Problem List
        </Link>
        <div className="work__nav">
          {prevSlug ? (
            <Link href={`/problems/${prevSlug}/description`} className="work__icon" aria-label="Previous problem">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </Link>
          ) : (
            <span className="work__icon work__icon--off" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </span>
          )}
          {nextSlug ? (
            <Link href={`/problems/${nextSlug}/description`} className="work__icon" aria-label="Next problem">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          ) : (
            <span className="work__icon work__icon--off" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </span>
          )}
          {randomSlug ? (
            <Link href={`/problems/${randomSlug}/description`} className="work__icon" aria-label="Pick a problem">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 7h4l10 10h4M3 17h4L17 7h4M17 3l4 4-4 4M17 13l4 4-4 4" />
              </svg>
            </Link>
          ) : null}
        </div>
        <span className="work__spacer" />
        {isAdmin ? (
          <button type="button" className="work__ai" title="AI help (not wired up yet)">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
            </svg>
            AI
          </button>
        ) : null}
      </div>

      <div
        className="work__split"
        ref={split}
        style={{ gridTemplateColumns: `${leftPct}% 9px minmax(0, 1fr)` }}
      >
        <section className="work__left">
          <nav className="work__tabs" aria-label="Problem sections">
            {tabs.map((tab) => {
              const href = `/problems/${slug}/${tab.segment}`;
              const on = pathname === href;
              return (
                <Link
                  key={tab.segment}
                  href={href}
                  className={on ? "work__tab work__tab--on" : "work__tab"}
                  aria-current={on ? "page" : undefined}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
          <div className="work__scroll">{left}</div>
        </section>

        <div
          className="work__divider"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize panes"
          onPointerDown={drag}
        />

        <section className="work__right" data-cases={caseTrace.map((ok) => (ok ? 1 : 0)).join("")}>
          {right}
        </section>
      </div>
    </div>
  );
}
