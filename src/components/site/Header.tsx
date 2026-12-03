import Link from "next/link";

export function Header() {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="site-header__brand">
          Leet<span className="site-header__brand-accent">Lens</span>
        </Link>
        <nav className="site-header__nav">
          <Link href="/problems/two-sum/description">Problems</Link>
          <a href="https://github.com/bwazik/LeetLens" rel="noreferrer">
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}
