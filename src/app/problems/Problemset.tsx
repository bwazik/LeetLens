"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ProblemSummary } from "@/lib/problems/queries";


/** Small stroke icons for the rail, drawn inline so the page loads no icon font. */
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

const LEVELS = ["all", "easy", "medium", "hard"] as const;
type Level = (typeof LEVELS)[number];

/**
 * The problemset, shaped like LeetCode's: topic chips across the top, a search
 * and difficulty bar under them, then dense rows carrying the number, the title
 * with its topics, and the difficulty in its colour.
 *
 * Every number on this page is ours: the chip counts are how many problems carry
 * that topic, and the total is how many problems are published. There is no
 * solved counter because the app keeps no per-user progress, and nothing here
 * invents one.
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
        <section className="problemset__banner">
          <h2 className="problemset__banner-title">Read the algorithm, not a description of it.</h2>
          <p className="problemset__banner-body">
            Every problem here plays the state the code actually holds at each step: the array, the
            map, the pointers, the answer.
          </p>
        </section>

        <div className="problemset__topics" role="group" aria-label="Topics">
          <button
            type="button"
            className={topic === null ? "chip chip--button chip--on" : "chip chip--button"}
            aria-pressed={topic === null}
            onClick={() => setTopic(null)}
          >
            All topics
          </button>
          {topics.map(([name, count]) => (
            <button
              key={name}
              type="button"
              className={topic === name ? "chip chip--button chip--on" : "chip chip--button"}
              aria-pressed={topic === name}
              onClick={() => setTopic(topic === name ? null : name)}
            >
              {name} <span className="problemset__count">{count}</span>
            </button>
          ))}
        </div>

        <div className="problemset__bar">
          <input
            className="problemset__search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search questions"
            aria-label="Search problems"
          />
          <div className="problemset__levels" role="group" aria-label="Difficulty">
            {LEVELS.map((item) => (
              <button
                key={item}
                type="button"
                className={item === level ? "chip chip--button chip--on" : "chip chip--button"}
                aria-pressed={item === level}
                onClick={() => setLevel(item)}
              >
                {item === "all" ? "All" : item}{" "}
                <span className="problemset__count">{counts[item]}</span>
              </button>
            ))}
          </div>
          <span className="problemset__total">
            {problems.length} problem{problems.length === 1 ? "" : "s"}
          </span>
        </div>

        {shown.length > 0 ? (
          <ul className="problemset__rows">
            {shown.map((problem) => (
              <li key={problem.slug} className="problemset__row">
                <Link href={`/problems/${problem.slug}/description`} className="problemset__link">
                  <span className="problemset__index">{problem.number}.</span>
                  <span className="problemset__title">
                    {problem.title}
                    {problem.tags.length > 0 ? (
                      <span className="problemset__tags">{problem.tags.join(" · ")}</span>
                    ) : null}
                  </span>
                  {problem.difficulty ? (
                    <span className={`problemset__diff problemset__diff--${problem.difficulty}`}>
                      {problem.difficulty}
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

        {shown.length !== problems.length ? (
          <p className="problemset__empty">
            Showing {shown.length} of {problems.length}.
          </p>
        ) : null}
      </div>
    </div>
  );
}
