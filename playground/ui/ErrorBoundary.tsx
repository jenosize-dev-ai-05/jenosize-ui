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
      <div className="flex flex-col gap-3 rounded-lg border border-error_subtle bg-error-primary p-6">
        <h2 className="text-lg font-semibold text-error-primary">This page failed to load</h2>
        <p className="text-sm text-tertiary">
          The component for this route threw while rendering — usually a broken or half-finished edit. Other pages are unaffected; fix the error and this page
          hot-reloads.
        </p>
        <pre className="overflow-auto rounded-lg bg-secondary p-3 font-mono text-xs text-primary">{error.message}</pre>
        <button
          type="button"
          onClick={() => this.setState({ error: null })}
          className="w-max cursor-pointer text-sm font-medium text-brand-secondary underline"
        >
          Retry
        </button>
      </div>
    );
  }
}
