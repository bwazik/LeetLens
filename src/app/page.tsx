import Link from "next/link";
import { listProblems } from "@/lib/problems/queries";

export default async function Home() {
  const problems = await listProblems();
  const [first] = problems;

  return (
    <div className="home">
      <section className="home__hero">
        <h1 className="home__title">Read the algorithm, not a description of it.</h1>
        <p className="home__lede">
          LeetCode problems with a player that shows the state the code actually holds at
          every step: the array, the map, the pointers, the answer.
        </p>
        {first ? (
          <Link href={`/problems/${first.slug}/description`} className="home__cta">
            Open {first.number}. {first.title}
          </Link>
        ) : (
          <p className="home__lede">No problem is published yet.</p>
        )}
      </section>

      {problems.length > 0 ? (
        <section className="home__list">
          <p className="home__list-label">
            {problems.length} problem{problems.length === 1 ? "" : "s"}
          </p>
          <ul className="problem-list">
            {problems.map((problem) => (
              <li key={problem.slug} className="problem-list__row">
                <Link href={`/problems/${problem.slug}/description`} className="problem-list__link">
                  <span className="problem-list__number">{problem.number}.</span>
                  <span className="problem-list__title">{problem.title}</span>
                  {problem.difficulty ? (
                    <span className={`pill pill--${problem.difficulty}`}>{problem.difficulty}</span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
