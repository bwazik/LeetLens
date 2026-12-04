import Link from "next/link";

/** The quiet line under a problem title. Uses the problem's own LeetCode URL. */
export function ProblemSource({ url }: { url: string | null }) {
  return (
    <p className="work__source">
      From{" "}
      {url ? (
        <a href={url} rel="noreferrer" target="_blank">
          LeetCode
        </a>
      ) : (
        "LeetCode"
      )}
    </p>
  );
}

/** The footer inside the fixed-height problem page, at the end of the left pane's scroll. */
export function WorkFoot() {
  return (
    <p className="work__foot">
      Problem statements and examples are from LeetCode. All rights belong to LeetCode.{" "}
      <Link href="/about">About</Link>
    </p>
  );
}
