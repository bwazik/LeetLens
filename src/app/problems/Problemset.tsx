"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ProblemSummary } from "@/lib/problems/queries";

const LEVELS = ["all", "easy", "medium", "hard"] as const;
type Level = (typeof LEVELS)[number];

const BANNERS = [
  { title: "33 problems", body: "every one plays a measured trace" },
  { title: "Measured, not narrated", body: "the state the code actually holds" },
  { title: "Read the run", body: "array, map, pointers, answer" },
  { title: "Open source", body: "the repo is public on GitHub" },
];

function RailIcon({ kind }: { kind: "list" | "home" | "code" }) {
  const paths: Record<string, string> = {
    list: "M4 6h16M4 12h16M4 18h10",
    home: "M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6H9v6H5a1 1 0 0 1-1-1z",
    code: "M9 8l-4 4 4 4M15 8l4 4-4 4",
  };
  return (
    <svg
      className="problemset__icon"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[kind]} />
    </svg>
  );
}

/**
 * The problemset, built to LeetCode's measured proportions: a 240px icon rail, a
 * 135px banner band of four cards, a topic row, the category pills, the search
 * bar with the count on the right, then 44px rows on a zebra fill.
 *
 * Every number on the page is ours: the topic counts are how many problems carry
 * that topic, and the total is how many are published. There is no solved
 * counter because the app keeps no per-user progress.
 */
export default function Problemset({ problems }: { problems: ProblemSummary[] }) {
  const [level, setLevel] = useState<Level>("all");
  const [topic, setTopic] = useState<string | null>(null);
  const [query, setQuery] = useState("");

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
    <div className="problemset">
      <nav className="problemset__rail" aria-label="Browse">
        <Link href="/problems" className="problemset__rail-link problemset__rail-link--on">
          <RailIcon kind="list" />
          Problems
        </Link>
        <Link href="/" className="problemset__rail-link">
          <RailIcon kind="home" />
          Home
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
          {BANNERS.map((banner, index) => (
            <div key={banner.title} className={`problemset__card problemset__card--${index + 1}`}>
              <p className="problemset__card-title">{banner.title}</p>
              <p className="problemset__card-body">{banner.body}</p>
            </div>
          ))}
        </div>

        <div className="problemset__topics">
          <button
            type="button"
            className={topic === null ? "problemset__topic problemset__topic--on" : "problemset__topic"}
            aria-pressed={topic === null}
            onClick={() => setTopic(null)}
          >
            All topics
          </button>
          {topics.map(([name, count]) => (
            <button
              key={name}
              type="button"
              className={topic === name ? "problemset__topic problemset__topic--on" : "problemset__topic"}
              aria-pressed={topic === name}
              onClick={() => setTopic(topic === name ? null : name)}
            >
              {name} <span className="problemset__topic-count">{count}</span>
            </button>
          ))}
        </div>

        <div className="problemset__tabs" role="group" aria-label="Category">
          <button
            type="button"
            className="problemset__tab problemset__tab--on"
            aria-pressed={true}
            onClick={() => setTopic(null)}
          >
            <span className="problemset__tab-dot" aria-hidden="true" />
            All Topics
          </button>
          <span className="problemset__tab problemset__tab--off">
            <span className="problemset__tab-dot" aria-hidden="true" />
            Algorithms <span className="problemset__topic-count">{problems.length}</span>
          </span>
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
          <div className="problemset__levels" role="group" aria-label="Difficulty">
            {LEVELS.map((item) => (
              <button
                key={item}
                type="button"
                className={item === level ? "problemset__level problemset__level--on" : "problemset__level"}
                aria-pressed={item === level}
                onClick={() => setLevel(item)}
              >
                {item === "all" ? "All" : item} <span className="problemset__topic-count">{counts[item]}</span>
              </button>
            ))}
          </div>
          <span className="problemset__total">
            {shown.length}/{problems.length} shown
          </span>
        </div>

        {shown.length > 0 ? (
          <ul className="problemset__rows">
            {shown.map((problem) => (
              <li key={problem.slug} className="problemset__row">
                <Link href={`/problems/${problem.slug}/description`} className="problemset__link">
                  <span className="problemset__title">
                    {problem.number}. {problem.title}
                  </span>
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
  );
}
