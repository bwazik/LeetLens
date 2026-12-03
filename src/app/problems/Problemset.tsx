"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ProblemSummary } from "@/lib/problems/queries";

const LEVELS = ["all", "easy", "medium", "hard"] as const;
type Level = (typeof LEVELS)[number];

/**
 * The problemset, shaped like LeetCode's: topic chips across the top, a search
 * and difficulty bar under them, then dense rows carrying the number, the title,
 * the acceptance rate and the difficulty colour.
 *
 * Every number on this page is real: the chip counts are how many problems carry
 * that topic, the acceptance rate is what LeetCode reports for the problem, and
 * the total is how many problems are published. There is no solved counter or
 * calendar because the app keeps no per-user progress, and nothing here invents
 * one.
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
          Problems
        </Link>
        <Link href="/" className="problemset__rail-link">
          Home
        </Link>
        <a
          href="https://github.com/bwazik/LeetLens"
          rel="noreferrer"
          className="problemset__rail-link"
        >
          Source
        </a>
      </nav>

      <div className="problemset__main">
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
            {shown.length}/{problems.length}
          </span>
        </div>

        {shown.length > 0 ? (
          <ul className="problemset__rows">
            {shown.map((problem, index) => (
              <li key={problem.slug} className="problemset__row">
                <Link href={`/problems/${problem.slug}/description`} className="problemset__link">
                  <span className="problemset__index">{index + 1}.</span>
                  <span className="problemset__title">
                    {problem.title}
                    {problem.tags.length > 0 ? (
                      <span className="problemset__tags">{problem.tags.join(" · ")}</span>
                    ) : null}
                  </span>
                  <span className="problemset__rate">
                    {problem.acceptance === null ? "-" : `${problem.acceptance.toFixed(1)}%`}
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
      </div>
    </div>
  );
}
