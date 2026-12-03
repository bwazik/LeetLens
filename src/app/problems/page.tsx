import { listProblems } from "@/lib/problems/queries";
import Problemset from "./Problemset";

export default async function ProblemsPage() {
  const problems = await listProblems();

  return <Problemset problems={problems} />;
}
