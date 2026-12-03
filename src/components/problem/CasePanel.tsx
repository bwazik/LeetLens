"use client";

import { useState } from "react";

export interface CaseData {
  input: string;
  output: string;
}

/**
 * The bottom panel, drawn like LeetCode's Testcase area: a 28px tab strip and
 * the selected case underneath. The cases are the problem's own examples.
 */
export function CasePanel({ cases }: { cases: CaseData[] }) {
  const [index, setIndex] = useState(0);
  if (cases.length === 0) return null;
  const active = cases[Math.min(index, cases.length - 1)];

  return (
    <div className="work__panel">
      <div className="work__panel-tabs" role="tablist" aria-label="Cases">
        {cases.map((item, position) => (
          <button
            key={item.input}
            type="button"
            role="tab"
            aria-selected={position === index}
            className={
              position === index ? "work__panel-tab work__panel-tab--on" : "work__panel-tab"
            }
            onClick={() => setIndex(position)}
          >
            Case {position + 1}
          </button>
        ))}
      </div>
      <div className="work__panel-body">
        <p className="work__panel-label">Input</p>
        <pre className="work__panel-code">{active.input}</pre>
        <p className="work__panel-label">Output</p>
        <pre className="work__panel-code">{active.output}</pre>
      </div>
    </div>
  );
}
