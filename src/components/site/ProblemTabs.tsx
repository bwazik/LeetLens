"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function ProblemTabs({
  slug,
  tabs,
}: {
  slug: string;
  tabs: readonly { segment: string; label: string }[];
}) {
  const pathname = usePathname();

  return (
    <nav className="problem-tabs" aria-label="Problem sections">
      {tabs.map((tab) => {
        const href = `/problems/${slug}/${tab.segment}`;
        const active = pathname === href;
        return (
          <Link
            key={tab.segment}
            href={href}
            className={active ? "problem-tabs__tab is-active" : "problem-tabs__tab"}
            aria-current={active ? "page" : undefined}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
