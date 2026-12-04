"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { ProblemSummary } from "@/lib/problems/queries";
import { AiPanel } from "@/components/problem/AiPanel";

const LEVELS = ["all", "easy", "medium", "hard"] as const;
type Level = (typeof LEVELS)[number];

const BANNERS: Array<{ title: string; body: string; art: "cells" | "stack" | "pointer" | "code" }> = [
  { title: "problems", body: "each one has a measured trace", art: "cells" },
  { title: "Step through a run", body: "the array, the map, the pointers", art: "stack" },
  { title: "Editorials in markdown", body: "the reasoning, not just the code", art: "pointer" },
  { title: "Open source", body: "the code is public on GitHub", art: "code" },
];

/** The graphic inside a banner card, drawn inline so the page loads no images. */
function CardArt({ kind }: { kind: "cells" | "stack" | "pointer" | "code" }) {
  return (
    <svg
      className="problemset__card-art"
      viewBox="0 0 120 90"
      width="120"
      height="90"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {kind === "cells" ? (
        <>
          <rect x="10" y="34" width="20" height="20" rx="4" fill="currentColor" opacity="0.85" />
          <rect x="36" y="34" width="20" height="20" rx="4" />
          <rect x="62" y="34" width="20" height="20" rx="4" />
          <rect x="88" y="34" width="20" height="20" rx="4" />
          <path d="M20 26v-8" />
        </>
      ) : null}
      {kind === "stack" ? (
        <>
          <rect x="24" y="58" width="72" height="14" rx="4" />
          <rect x="32" y="40" width="56" height="14" rx="4" />
          <rect x="40" y="22" width="40" height="14" rx="4" fill="currentColor" opacity="0.85" />
        </>
      ) : null}
      {kind === "pointer" ? (
        <>
          <rect x="14" y="46" width="16" height="16" rx="3" fill="currentColor" opacity="0.85" />
          <rect x="34" y="46" width="16" height="16" rx="3" />
          <rect x="54" y="46" width="16" height="16" rx="3" />
          <rect x="74" y="46" width="16" height="16" rx="3" />
          <path d="M22 40V26h60" />
          <path d="M78 22l6 4-6 4" />
        </>
      ) : null}
      {kind === "code" ? (
        <>
          <path d="M40 30l-16 15 16 15" />
          <path d="M80 30l16 15-16 15" />
          <path d="M68 26l-16 38" />
        </>
      ) : null}
    </svg>
  );
}

function RailIcon({ kind }: { kind: "list" | "home" | "code" }) {
  // Light outline glyphs: their rail draws thin line icons (about 1px strokes at
  // 16px), not solid ones.
  const paths: Record<string, string> = {
    list: "M3 5.5h18M3 12h18M3 18.5h11",
    home: "M3.5 11 12 3.5 20.5 11M5.5 9.5V20.5h13V9.5M10 20.5v-6h4v6",
    code: "M8.5 6 2.5 12l6 6M15.5 6l6 6-6 6",
  };
  return (
    <svg
      className="problemset__icon"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[kind]} />
    </svg>
  );
}

/** The 18px glyph each category pill carries, on their 0 0 24 24 grid. */
function TabIcon({ kind }: { kind: "grid" | "chart" }) {
  return (
    <svg
      className="problemset__tab-icon"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {kind === "grid" ? (
        <>
          <rect x="3" y="3" width="7" height="7" rx="2" />
          <rect x="14" y="3" width="7" height="7" rx="2" />
          <rect x="3" y="14" width="7" height="7" rx="2" />
          <rect x="14" y="14" width="7" height="7" rx="2" />
        </>
      ) : (
        <>
          <path d="M4 20V10M10 20V4M16 20v-7M22 20V7" />
        </>
      )}
    </svg>
  );
}

/**
 * The problemset, built to LeetCode's measured proportions: a full-bleed 50px
 * header, a 240px icon rail flush against the left edge, a 135px banner band of
 * four cards, the topic row, the category pills, the search row with its sort and
 * filter buttons, then 44px rows on a zebra fill.
 *
 * Every number on the page is ours: the topic counts are how many problems carry
 * that topic, and the total is how many are published. There is no solved
 * counter because the app keeps no per-user progress.
 */
export default function Problemset({ problems }: { problems: ProblemSummary[] }) {
  const router = useRouter();
  const [level, setLevel] = useState<Level>("all");
  const [topic, setTopic] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showLevels, setShowLevels] = useState(false);
  const [topicsOpen, setTopicsOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  const topics = useMemo(() => {
    const tally = new Map<string, number>();
    for (const problem of problems) {
      for (const name of problem.tags) tally.set(name, (tally.get(name) ?? 0) + 1);
    }
    return [...tally.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [problems]);

  const counts = useMemo(() => {
    const tally: Record<Level, number> = { all: problems.length, easy: 0, medium: 0, hard: 0 };
    for (const problem of problems) {
      if (problem.difficulty) tally[problem.difficulty] += 1;
    }
    return tally;
  }, [problems]);

  const banners = useMemo(
    () =>
      BANNERS.map((banner, index) =>
        index === 0 ? { ...banner, title: `${problems.length} problems` } : banner,
      ),
    [problems.length],
  );

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return problems.filter((problem) => {
      if (level !== "all" && problem.difficulty !== level) return false;
      if (topic && !problem.tags.includes(topic)) return false;
      if (!needle) return true;
      return (
        problem.title.toLowerCase().includes(needle) ||
        String(problem.number) === needle.replace(/^#/, "")
      );
    });
  }, [problems, level, topic, query]);

  return (
    <div className="problemset-page">
      <div className="problemset">
        <nav className="problemset__rail" aria-label="Browse">
          <Link href="/" className="problemset__rail-link problemset__rail-link--on">
            <RailIcon kind="list" />
            Problems
          </Link>
          <a
            href="https://github.com/bwazik/LeetLens"
            rel="noreferrer"
            className="problemset__rail-link"
          >
            <RailIcon kind="code" />
            Source
          </a>
        </nav>

        <div className="problemset__main">
          <div className="problemset__band">
            {banners.map((banner, index) => (
              <div key={banner.title} className={`problemset__card problemset__card--${index + 1}`}>
                <div className="problemset__card-text">
                  <p className="problemset__card-title">{banner.title}</p>
                  <p className="problemset__card-body">{banner.body}</p>
                </div>
                <CardArt kind={banner.art} />
              </div>
            ))}
          </div>

          <div className="problemset__filters">
          <div className="problemset__topics">
            {(topicsOpen ? topics : topics.slice(0, 7)).map(([name, count]) => (
              <button
                key={name}
                type="button"
                className={
                  topic === name ? "problemset__topic problemset__topic--on" : "problemset__topic"
                }
                aria-pressed={topic === name}
                onClick={() => setTopic(topic === name ? null : name)}
              >
                {name} <span className="problemset__topic-count">{count}</span>
              </button>
            ))}
            {topics.length > 7 ? (
              <button
                type="button"
                className="problemset__topic problemset__topic-more"
                aria-expanded={topicsOpen}
                onClick={() => setTopicsOpen(!topicsOpen)}
              >
                {topicsOpen ? "Collapse" : "Expand"}
                <svg
                  viewBox="0 0 24 24"
                  width="12"
                  height="12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d={topicsOpen ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
                </svg>
              </button>
            ) : null}
          </div>

          <div className="problemset__tabs" role="group" aria-label="Category">
            <button
              type="button"
              className={topic === null ? "problemset__tab problemset__tab--on" : "problemset__tab problemset__tab--off"}
              aria-pressed={topic === null}
              onClick={() => setTopic(null)}
            >
              <TabIcon kind="grid" />
              All Topics
            </button>
            <span className="problemset__tab problemset__tab--off problemset__tab--algo">
              <TabIcon kind="chart" />
              Algorithms
            </span>
          </div>
          </div>

          <div className="problemset__bar">
            <div className="problemset__searchwrap">
              <svg
                className="problemset__searchicon"
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="6" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <input
                className="problemset__search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search questions"
                aria-label="Search problems"
              />
            </div>
            <button
              type="button"
              className="problemset__iconbtn"
              aria-label="Sort by number"
              title="Sort by number"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M8 5v14M5 8l3-3 3 3M16 19V5M13 16l3 3 3-3" />
              </svg>
            </button>
            <button
              type="button"
              className={showLevels ? "problemset__iconbtn problemset__iconbtn--on" : "problemset__iconbtn"}
              aria-label="Filter by difficulty"
              aria-expanded={showLevels}
              title="Filter by difficulty"
              onClick={() => setShowLevels(!showLevels)}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M4 6h16M7 12h10M10 18h4" />
              </svg>
            </button>
            <span className="problemset__total">
              {shown.length}/{problems.length} shown
            </span>
            <button
              type="button"
              className={aiOpen ? "problemset__iconbtn problemset__iconbtn--on" : "problemset__iconbtn"}
              aria-label="LeetLens AI"
              aria-pressed={aiOpen}
              title="LeetLens AI: add a new problem"
              onClick={() => setAiOpen((v) => !v)}
            >
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="ai-home-sparkle" x1="0.5" y1="3" x2="28" y2="15.5" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#AF52DE" />
                    <stop offset="1" stopColor="#007AFF" />
                  </linearGradient>
                </defs>
                <path fill="url(#ai-home-sparkle)" d="M10.2188 2.6875L12 2L12.6562 0.25C12.6875 0.09375 12.8438 0 13 0C13.125 0 13.2812 0.09375 13.3125 0.25L14 2L15.75 2.6875C15.9062 2.71875 16 2.875 16 3C16 3.15625 15.9062 3.3125 15.75 3.34375L14 4L13.3125 5.78125C13.2812 5.90625 13.125 6 13 6C12.8438 6 12.6875 5.90625 12.6562 5.78125L12 4L10.2188 3.34375C10.0938 3.3125 10 3.15625 10 3C10 2.875 10.0938 2.71875 10.2188 2.6875ZM6.40625 2.3125L8.03125 5.875L11.5938 7.5C11.7812 7.59375 11.9062 7.78125 11.9062 7.96875C11.9062 8.15625 11.7812 8.34375 11.5938 8.40625L8.03125 10.0625L6.40625 13.625C6.3125 13.8125 6.125 13.9375 5.9375 13.9375C5.75 13.9375 5.5625 13.8125 5.5 13.625L3.84375 10.0625L0.28125 8.4375C0.09375 8.34375 0 8.15625 0 7.96875C0 7.78125 0.09375 7.59375 0.28125 7.5L3.84375 5.875L5.5 2.3125C5.5625 2.125 5.75 2 5.9375 2C6.125 2 6.3125 2.125 6.40625 2.3125ZM12 12L12.6562 10.25C12.6875 10.0938 12.8438 10 13 10C13.125 10 13.2812 10.0938 13.3125 10.25L14 12L15.75 12.6875C15.9062 12.7188 16 12.875 16 13C16 13.1562 15.9062 13.3125 15.75 13.3438L14 14L13.3125 15.7812C13.2812 15.9062 13.125 16 13 16C12.8438 16 12.6875 15.9062 12.6562 15.7812L12 14L10.2188 13.3438C10.0938 13.3125 10 13.1562 10 13C10 12.875 10.0938 12.7188 10.2188 12.6875L12 12Z" />
              </svg>
            </button>
            <button
              type="button"
              className="problemset__shuffle"
              aria-label="Pick a random problem"
              title="Pick a random problem"
              disabled={shown.length === 0}
              onClick={() => {
                const pick = shown[Math.floor(Math.random() * shown.length)];
                if (pick) router.push(`/problems/${pick.slug}/description`);
              }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 7h4l10 10h4M3 17h4L17 7h4M17 3l4 4-4 4M17 13l4 4-4 4" />
              </svg>
            </button>
          </div>

          <div
            className={showLevels ? "problemset__levels problemset__levels--open" : "problemset__levels"}
            role="group"
            aria-label="Difficulty"
          >
            {LEVELS.map((item) => (
              <button
                key={item}
                type="button"
                className={
                  item === level ? "problemset__level problemset__level--on" : "problemset__level"
                }
                aria-pressed={item === level}
                onClick={() => setLevel(item)}
              >
                {item === "all" ? "All" : item}{" "}
                <span className="problemset__topic-count">{counts[item]}</span>
              </button>
            ))}
          </div>

          {shown.length > 0 ? (
            <ul className="problemset__rows">
              {shown.map((problem) => (
                <li key={problem.slug} className="problemset__row">
                  <Link href={`/problems/${problem.slug}/description`} className="problemset__link">
                    <span className="problemset__status" aria-hidden="true" />
                    <span className="problemset__title">
                      {problem.number}. {problem.title}
                    </span>
                    <span className="problemset__acc" />
                    {problem.difficulty ? (
                      <span className={`problemset__diff problemset__diff--${problem.difficulty}`}>
                        {problem.difficulty === "medium" ? "Med." : problem.difficulty}
                      </span>
                    ) : (
                      <span className="problemset__diff">-</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="problemset__empty">Nothing matches that search.</p>
          )}
        </div>
      </div>
      {aiOpen ? (
        <aside className="ai-drawer">
          <AiPanel scope="problem" onClose={() => setAiOpen(false)} />
        </aside>
      ) : null}
    </div>
  );
}
