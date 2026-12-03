import Link from "next/link";
import { PROBLEMS } from "./problems/_fixtures";

export default function Home() {
  return (
    <div className="home">
      <section className="home__hero">
        <h1 className="home__title">Read the algorithm, not a description of it.</h1>
        <p className="home__lede">
          LeetCode problems with a player that shows the state the code actually holds at
          every step: the array, the map, the pointers, the answer.
        </p>
        <Link href={`/problems/${PROBLEMS[0].slug}/description`} className="home__cta">
          Open {PROBLEMS[0].number}. {PROBLEMS[0].title}
        </Link>
      </section>
    </div>
  );
}
