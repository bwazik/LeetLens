import Link from "next/link";

export interface SolutionRow {
  id: string;
  label: string;
  summary: string;
}

/** One row per approach; `activeId` is the approach the trace is playing. */
export function SolutionRows({
  rows,
  activeId,
  href,
}: {
  rows: SolutionRow[];
  activeId: string | null;
  href: string;
}) {
  return (
    <div className="sol-list">
      {rows.map((row) => {
        const active = row.id === activeId;
        return (
          <Link
            key={row.id}
            href={href + "?solution=" + row.id}
            className={active ? "sol-row sol-row--on" : "sol-row"}
            aria-current={active ? "true" : undefined}
          >
            <span className="sol-row__avatar" aria-hidden="true">
              <svg viewBox="1 -1 41 41" width="20" height="20">
                <circle cx="20" cy="18" r="14" fill="none" stroke="currentColor" strokeWidth="3.2" />
                <rect x="16.9" y="14.8" width="6.2" height="6.4" rx="1.4" fill="var(--accent)" stroke="var(--accent)" strokeWidth="1.7" />
                <path d="M30 28 38.5 36.5" stroke="var(--accent)" strokeWidth="3.8" strokeLinecap="round" />
              </svg>
            </span>
            <span className="sol-row__body">
              <span className="sol-row__author">LeetLens</span>
              <span className="sol-row__title">{row.label}</span>
              <span className="sol-row__summary">{row.summary}</span>
              <span className="sol-row__stats">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 4v16l14-8z" />
                </svg>
                {active ? "Playing this one" : "Play this one"}
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
