"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SolutionRows, type SolutionRow } from "./SolutionRows";

/**
 * The one place an approach is chosen. The row for the approach the trace is
 * playing carries the selected state, so the list itself says what is on screen.
 */
export function SolutionsList({ rows, fallbackId }: { rows: SolutionRow[]; fallbackId: string | null }) {
  const path = usePathname();
  const router = useRouter();
  const picked = useSearchParams().get("solution");
  const known = picked === null || rows.some((row) => row.id === picked);

  // An address that names an approach this problem does not have must not quietly
  // show a different one: it goes to the problem's own solutions page instead.
  useEffect(() => {
    if (!known) router.replace(path);
  }, [known, path, router]);

  const activeId = picked !== null && known ? picked : fallbackId;
  return <SolutionRows rows={rows} activeId={activeId} href={path} />;
}
