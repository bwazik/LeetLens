import type { Metadata } from "next";

export const metadata: Metadata = { title: "About | LeetLens" };

export default function AboutPage() {
  return (
    <article className="about">
      <h1 className="about__title">About LeetLens</h1>
      <p>
        LeetLens shows how an algorithm&apos;s state changes step by step, measured from the code
        rather than narrated.
      </p>
      <p>
        The problem statements and examples on this site are from{" "}
        <a href="https://leetcode.com" rel="noreferrer" target="_blank">
          LeetCode
        </a>
        , and all rights to them belong to LeetCode. Each problem page links to the original
        problem.
      </p>
      <p>LeetLens is not affiliated with LeetCode.</p>
    </article>
  );
}
