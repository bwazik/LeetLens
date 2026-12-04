import type { Metadata } from "next";

export const metadata: Metadata = { title: "About | LeetLens" };

export default function AboutPage() {
  return (
    <article className="about">
      <header className="about__head">
        <h1 className="about__title">
          About <strong>LeetLens</strong>
        </h1>
      </header>

      <section className="about__section">
        <p>
          LeetLens shows how an algorithm&apos;s state changes step by step, measured from the code
          rather than narrated.
        </p>
      </section>

      <section className="about__section">
        <h2>Problem content</h2>
        <p>
          The problem statements and examples on this site are from{" "}
          <a href="https://leetcode.com" rel="noreferrer" target="_blank">
            LeetCode
          </a>
          , and all rights to them belong to LeetCode.
        </p>
        <p>
          Each problem page links to the original problem on LeetCode, where you can read the full
          statement, submit a solution and see the discussion.
        </p>
      </section>

      <section className="about__section">
        <h2>Affiliation</h2>
        <p>LeetLens is not affiliated with LeetCode.</p>
      </section>
    </article>
  );
}
