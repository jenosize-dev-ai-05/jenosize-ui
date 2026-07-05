import * as React from "react";

import { ToastProvider } from "../src";

import { bySlug } from "./components-registry";
import { Shell } from "./layout/Shell";
import { NotFoundPage } from "./pages/NotFoundPage";
import { OverviewPage } from "./pages/OverviewPage";
import { useHashRoute } from "./router";
import { ErrorBoundary } from "./ui/ErrorBoundary";

function resolveRoute(route: string): { title: string; slug: string; element: React.ReactNode } {
  if (route === "/") return { title: "Overview", slug: "/", element: <OverviewPage /> };

  const match = route.match(/^\/components\/(.+)$/);
  const slug = match?.[1];
  if (slug) {
    const entry = bySlug.get(slug);
    if (entry) {
      const Page = entry.page;
      // lazy() pages must render under Suspense; the ErrorBoundary (keyed by slug so it
      // clears on navigation) keeps a broken page from taking down the whole playground.
      return {
        title: entry.title,
        slug,
        element: (
          <ErrorBoundary resetKey={slug}>
            <React.Suspense fallback={<div className="text-sm text-fg-muted">Loading…</div>}>
              <Page />
            </React.Suspense>
          </ErrorBoundary>
        ),
      };
    }
  }

  return { title: "Not found", slug: "__not-found__", element: <NotFoundPage /> };
}

export function App() {
  const route = useHashRoute();
  const { title, element } = resolveRoute(route);

  return (
    <>
      <Shell title={title}>{element}</Shell>
      <ToastProvider />
    </>
  );
}
