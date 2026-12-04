"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { FullscreenContext, PickedApproachContext } from "@/components/problem/Fullscreen";
import { KeyboardModeContext } from "@/components/problem/KeyboardMode";
import { RailSplitContext } from "@/components/problem/RailSplit";
import { TopLinks } from "@/components/problem/TopLinks";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { WorkFoot } from "@/components/problem/Attribution";
import { AiPanel } from "@/components/problem/AiPanel";
import { AiButton } from "@/components/site/AiButton";
import { ThemeToggle } from "@/components/site/ThemeToggle";

const ICON = {
  description: (
    <>
      <rect x="4" y="2" width="16" height="20" rx="3" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </>
  ),
  editorial: (
    <>
      <path d="M12 7v14" />
      <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
    </>
  ),
  solutions: (
    <>
      <path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2" />
      <path d="M8.5 2h7" />
    </>
  ),
} as const;

/** The right column: the trace, switched to the approach picked on the Solutions tab (?solution=id). */
function RightPane({ right }: { right: React.ReactNode }) {
  const pathname = usePathname();
  const picked = useSearchParams().get("solution");
  return (
    <PickedApproachContext.Provider value={pathname.endsWith("/solutions") ? picked : null}>
      <div className="work__stack">{right}</div>
    </PickedApproachContext.Provider>
  );
}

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
  leetcodeUrl,
}: {
  slug: string;
  tabs: readonly WorkbenchTab[];
  prevSlug: string | null;
  nextSlug: string | null;
  randomSlug: string | null;
  left: React.ReactNode;
  right: React.ReactNode;
  caseTrace: boolean[];
  leetcodeUrl: string | null;
}) {
  const pathname = usePathname();
  const split = useRef<HTMLDivElement | null>(null);
  const [full, setFull] = useState(false);
  // The keyboard mode: every player's controls row gives way to the shortcut
  // strip, and the drawings take the room. Escape leaves it, and the button that
  // starts it says so while it is on.
  const [keys, setKeys] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [railSplit, setRailSplit] = useState<number | null>(null);
  useEffect(() => {
    if (!full && !keys) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFull(false);
        setKeys(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [full, keys]);
  // The split stays at the stylesheet's share until the reader drags the divider:
  // a wide screen hands more width to the variables column, and the CSS owns that
  // number so the first paint is already right.
  const [leftPct, setLeftPct] = useState<number | null>(null);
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
    <FullscreenContext.Provider value={{ full, toggle: () => setFull((v) => !v) }}>
    <KeyboardModeContext.Provider value={{ keys, toggle: () => setKeys((v) => !v) }}>
    <RailSplitContext.Provider value={{ split: railSplit, setSplit: setRailSplit }}>
    <div className={`work${full ? " work--full" : ""}${aiOpen ? " work--ai" : ""}`} data-tab={pathname.split("/").pop()} data-cases={caseTrace.map((ok) => (ok ? 1 : 0)).join("")}>
      <div className="work__bar">
        <Link href="/" className="work__logo" aria-label="LeetLens home">
          <svg viewBox="1 -1 41 41" width="24" height="24" aria-hidden="true">
            <circle cx="20" cy="18" r="14" fill="none" stroke="currentColor" strokeWidth="3.2" />
            <rect x="10.2" y="14.8" width="6.2" height="6.4" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <rect x="16.9" y="14.8" width="6.2" height="6.4" rx="1.4" fill="var(--accent)" stroke="var(--accent)" strokeWidth="1.7" />
            <rect x="23.6" y="14.8" width="6.2" height="6.4" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <path d="M30 28 38.5 36.5" stroke="var(--accent)" strokeWidth="3.8" strokeLinecap="round" />
          </svg>
        </Link>
        <span className="work__sep" aria-hidden="true" />
        <Link href="/" className="work__list" aria-label="Problem List" title="Problem List">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h10" />
          </svg>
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
        <span className="work__center">
          <AiButton variant="icon" panelOpen={aiOpen} onPanelToggle={() => setAiOpen((v) => !v)} />
          <TopLinks url={leetcodeUrl} />
        </span>
        <ThemeToggle />
      </div>

      <div
        className="work__split"
        ref={split}
        style={{
          gridTemplateColumns: aiOpen
            ? leftPct === null
              ? "minmax(0, 1fr) 9px minmax(0, 1fr) 9px minmax(0, 1fr)"
              : `calc(${leftPct}% * 0.6667) 9px minmax(0, 1fr) 9px 33.333%`
            : `${leftPct === null ? "var(--work-split, 50%)" : `${leftPct}%`} 9px minmax(0, 1fr)`,
        }}
      >
        <section className="work__left">
          <nav className="work__tabs" aria-label="Problem sections">
            {tabs.map((tab, index) => {
              const href = `/problems/${slug}/${tab.segment}`;
              const on = pathname === href;
              const icon = ICON[tab.segment as keyof typeof ICON];
              return (
                <span key={tab.segment} className="work__tabwrap">
                  {index > 0 ? <span className="work__tabsep" aria-hidden="true" /> : null}
                  <Link
                    href={href}
                    className={on ? "work__tab work__tab--on" : "work__tab"}
                    aria-current={on ? "page" : undefined}
                  >
                    {icon ? (
                      <svg className={`work__tabicon work__tabicon--${tab.segment}`} viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        {icon}
                      </svg>
                    ) : null}
                    {tab.label}
                  </Link>
                </span>
              );
            })}
          </nav>
          <div className="work__scroll">
            {left}
            <WorkFoot />
          </div>
        </section>

        <div
          className="work__divider"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize panes"
          onPointerDown={drag}
        />

        <section className="work__right" data-cases={caseTrace.map((ok) => (ok ? 1 : 0)).join("")}>
          <Suspense fallback={<div className="work__stack">{right}</div>}>
            <RightPane right={right} />
          </Suspense>
        </section>
        {aiOpen ? (
          <>
            <div className="work__divider work__divider--static" aria-hidden="true" />
            <AiPanel scope="approach" slug={slug} onClose={() => setAiOpen(false)} />
          </>
        ) : null}
      </div>
    </div>
    </RailSplitContext.Provider>
    </KeyboardModeContext.Provider>
    </FullscreenContext.Provider>
  );
}
