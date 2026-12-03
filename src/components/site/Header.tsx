import Link from "next/link";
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
          Leet<span className="site-header__brand-accent">Lens</span>
        </Link>
        <nav className="site-header__nav">
          <Link href="/problems" className="site-header__nav-link site-header__nav-link--on">
            Problems
          </Link>
          <a
            href="https://github.com/bwazik/LeetLens"
            rel="noreferrer"
            className="site-header__nav-link"
          >
            GitHub
          </a>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
