import { listProblems } from "@/lib/problems/queries";
import Problemset from "@/components/problemset/Problemset";

/** The problemset is the home page. */
export default async function Home() {
  const problems = await listProblems();

  return <Problemset problems={problems} />;
}
