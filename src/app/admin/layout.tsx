import type { Metadata } from "next";

/**
 * /admin is never indexed, and never linked from the public pages.
 */
export const metadata: Metadata = {
  title: "Admin · LeetLens",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin">{children}</div>;
}
