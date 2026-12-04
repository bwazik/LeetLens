"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function HeaderNav() {
  const pathname = usePathname();
  const cls = (on: boolean) => (on ? "site-header__nav-link site-header__nav-link--on" : "site-header__nav-link");
  return (
    <nav className="site-header__nav">
      <Link href="/" className={cls(pathname === "/")}>
        Problems
      </Link>
      <Link href="/about" className={cls(pathname === "/about")}>
        About
      </Link>
      <a href="https://github.com/bwazik/LeetLens" rel="noreferrer" className="site-header__nav-link">
        GitHub
      </a>
    </nav>
  );
}
