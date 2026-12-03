import { lazy, Suspense } from "react";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LoadingState } from "./components/states/LoadingState";
import { startPlanWorker } from "./shell/plan-source";

/** The visualizer shell is code-split, which is also what gives the app a
 *  real loading state instead of a pretend one. */
const VisualizerShell = lazy(() => import("./shell/VisualizerShell"));

/** Boot the worker while the shell chunk is still loading, so the first plan
 *  does not wait for it. It measures nothing until a problem is opened. */
startPlanWorker();

export default function App() {
  return (
    <main className="shell">
      <div className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 lg:py-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="t-lg strong">LeetLens</h1>
            <p className="t-sm muted mt-1">
              Measured state, not narrated state. Three plans, five view kinds, one renderer.
            </p>
          </div>
          <span className="chip">starter</span>
        </header>

        <ErrorBoundary>
          <Suspense fallback={<LoadingState />}>
            <VisualizerShell />
          </Suspense>
        </ErrorBoundary>
      </div>
    </main>
  );
}
