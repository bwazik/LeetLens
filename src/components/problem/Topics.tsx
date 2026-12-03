"use client";

import { useEffect, useRef, useState } from "react";

const EVENT = "leetlens:topics";

const TAG_ICON = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
    <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
  </svg>
);

/** The "Topics" chip under the title. Like leetcode.com's, it opens the topics section at the bottom. */
export function TopicsChip() {
  return (
    <button
      type="button"
      className="work__pill work__pill--topics"
      onClick={() => window.dispatchEvent(new Event(EVENT))}
    >
      {TAG_ICON}
      Topics
    </button>
  );
}

/** The collapsible "Topics" row at the bottom of the statement, listing the problem's real tags. */
export function TopicsSection({ tags }: { tags: string[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const show = () => {
      setOpen(true);
      window.setTimeout(() => root.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 30);
    };
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);

  if (tags.length === 0) return null;
  return (
    <div className="work__topics" ref={root} id="topics">
      <button
        type="button"
        className="work__topics-head"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="work__topics-icon">{TAG_ICON}</span>
        <span className="work__topics-label">Topics</span>
        <svg className={open ? "work__topics-chev work__topics-chev--open" : "work__topics-chev"} viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open ? (
        <ul className="work__topics-list">
          {tags.map((tag) => (
            <li key={tag} className="work__tag work__tag--muted">
              {tag}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
