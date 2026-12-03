"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ProblemSummary } from "@/lib/problems/queries";

const LEVELS = ["all", "easy", "medium", "hard"] as const;
type Level = (typeof LEVELS)[number];

/**
 * The problemset: every published problem on one page, narrowed by a difficulty
 * filter and a text box. The rows are already on the page, so filtering is local
 * and instant; nothing here reads the network.
 */
export default function Problemset({ problems }: { problems: ProblemSummary[] }) {
  const [level, setLevel] = useState<Level>("all");
  const [query, setQuery] = useState("");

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
      if (!needle) return true;
      return (
        problem.title.toLowerCase().includes(needle) ||
        String(problem.number) === needle.replace(/^#/, "")
      );
    });
  }, [problems, level, query]);

  return (
    <div className="problemset">
      <div className="problemset__bar">
        <input
          className="problemset__search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by title or number"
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
      </div>

      <p className="problemset__meta">
        Showing {shown.length} of {problems.length}
      </p>

      {shown.length > 0 ? (
        <ul className="problem-list">
          {shown.map((problem) => (
            <li key={problem.slug} className="problem-list__row">
              <Link href={`/problems/${problem.slug}/description`} className="problem-list__link">
                <span className="problem-list__number">{problem.number}.</span>
                <span className="problem-list__title">{problem.title}</span>
                {problem.difficulty ? (
                  <span className={`pill pill--${problem.difficulty}`}>{problem.difficulty}</span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="problemset__empty">Nothing matches that search.</p>
      )}
    </div>
  );
}
