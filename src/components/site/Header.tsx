import Link from "next/link";
import { AiButton } from "./AiButton";
import { ThemeToggle } from "./ThemeToggle";

/**
 * The site header, built to LeetCode's measured header: a full-bleed white bar
 * 50px tall, the wordmark against the left edge, and the links inline after it
 * with a 23px gap, 16px text, the current page dark and the rest at 55% black.
 */
export function Header() {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="site-header__brand">
          <svg className="site-header__mark" viewBox="1 -1 41 41" width="28" height="28" aria-hidden="true">
            <circle cx="20" cy="18" r="14" fill="none" stroke="currentColor" strokeWidth="3.2" />
            <rect x="10.2" y="14.8" width="6.2" height="6.4" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <rect x="16.9" y="14.8" width="6.2" height="6.4" rx="1.4" fill="var(--accent)" stroke="var(--accent)" strokeWidth="1.7" />
            <rect x="23.6" y="14.8" width="6.2" height="6.4" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <path d="M30 28 38.5 36.5" stroke="var(--accent)" strokeWidth="3.8" strokeLinecap="round" />
          </svg>
          <span>
            Leet<span className="site-header__brand-accent">Lens</span>
          </span>
        </Link>
        <nav className="site-header__nav">
          <Link href="/" className="site-header__nav-link site-header__nav-link--on">
            Problems
          </Link>
          <Link href="/about" className="site-header__nav-link">
            About
          </Link>
          <a
            href="https://github.com/bwazik/LeetLens"
            rel="noreferrer"
            className="site-header__nav-link"
          >
            GitHub
          </a>
        </nav>
        <AiButton />
        <ThemeToggle />
      </div>
    </header>
  );
}
