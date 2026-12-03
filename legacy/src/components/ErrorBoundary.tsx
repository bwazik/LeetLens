import { Component, type ErrorInfo, type ReactNode } from "react";
import { ErrorState } from "./states/ErrorState";

interface Props {
  children: ReactNode;
}

interface State {
  message: string | null;
}

/** Keeps a bad plan from blanking the page. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { message: null };

  static getDerivedStateFromError(error: unknown): State {
    return { message: error instanceof Error ? error.message : String(error) };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error("Plan failed to render", error, info.componentStack);
  }

  render() {
    if (this.state.message !== null) {
      return <ErrorState message={this.state.message} onRetry={() => window.location.reload()} />;
    }
    return this.props.children;
  }
}
