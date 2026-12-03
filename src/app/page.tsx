import Link from "next/link";
import { listProblems } from "@/lib/problems/queries";

export default async function Home() {
  const [first] = await listProblems();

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
    </div>
  );
}
