import * as React from "react";

interface ErrorBoundaryProps {
  /** Change this (e.g. the route slug) to auto-reset the boundary when navigating away. */
  resetKey?: string;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Per-route safety net for the playground. A single in-progress component with a broken
 * import/render used to throw through the eager registry and white-screen the WHOLE app;
 * wrapping each route in this boundary keeps the failure scoped to its own page so the rest
 * of the playground stays usable. Resets automatically when `resetKey` (the slug) changes.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override state: ErrorBoundaryState = { error: null };

  override componentDidUpdate(prev: ErrorBoundaryProps) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  override render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex flex-col gap-3 rounded-lg border border-border-error bg-bg-error-soft p-6">
        <h2 className="text-lg font-semibold text-fg-error">This page failed to load</h2>
        <p className="text-sm text-fg-muted">
          The component for this route threw while rendering — usually a broken or half-finished edit. Other pages are unaffected; fix the error and this page hot-reloads.
        </p>
        <pre className="overflow-auto rounded-md bg-bg-subtle p-3 font-mono text-xs text-fg">{error.message}</pre>
        <button
          type="button"
          onClick={() => this.setState({ error: null })}
          className="w-max cursor-pointer text-sm font-medium text-fg-brand underline"
        >
          Retry
        </button>
      </div>
    );
  }
}
