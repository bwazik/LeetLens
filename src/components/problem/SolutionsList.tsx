"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { SolutionRows, type SolutionRow } from "./SolutionRows";

/**
 * The one place an approach is chosen. The row for the approach the trace is
 * playing carries the selected state, so the list itself says what is on screen.
 */
export function SolutionsList({ rows, fallbackId }: { rows: SolutionRow[]; fallbackId: string | null }) {
  const path = usePathname();
  const picked = useSearchParams().get("solution");
  const activeId = picked && rows.some((row) => row.id === picked) ? picked : fallbackId;
  return <SolutionRows rows={rows} activeId={activeId} href={path} />;
}
