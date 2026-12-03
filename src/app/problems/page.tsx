import { listProblems } from "@/lib/problems/queries";
import Problemset from "./Problemset";

export default async function ProblemsPage() {
  const problems = await listProblems();

  return (
    <div className="page">
      <h1 className="page__title">Problems</h1>
      <p className="page__lede">
        {problems.length} problem{problems.length === 1 ? "" : "s"}, in LeetCode order.
      </p>
      <Problemset problems={problems} />
    </div>
  );
}
