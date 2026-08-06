import * as React from "react";

import { ToastProvider } from "../src";

import { bySlug } from "./components-registry";
import { Shell } from "./layout/Shell";
import { NotFoundPage } from "./pages/NotFoundPage";
import { OverviewPage } from "./pages/OverviewPage";
import { useHashRoute } from "./router";
import { ToastConfigProvider } from "./toast-config";
import { ErrorBoundary } from "./ui/ErrorBoundary";

function resolveRoute(route: string): { title: string; slug: string; wide: boolean; element: React.ReactNode } {
  if (route === "/") return { title: "Overview", slug: "/", wide: false, element: <OverviewPage /> };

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
        wide: entry.wide ?? false,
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

  return { title: "Not found", slug: "__not-found__", wide: false, element: <NotFoundPage /> };
}

export function App() {
  const route = useHashRoute();
  const { title, wide, element } = resolveRoute(route);

  return (
    // The single provider, but with its props held in state so the Toast page's
    // provider playground can drive them live (see ./toast-config).
    <ToastConfigProvider>
      {(toastConfig) => (
        <>
          <Shell title={title} wide={wide}>
            {element}
          </Shell>
          <ToastProvider {...toastConfig} />
        </>
      )}
    </ToastConfigProvider>
  );
}
