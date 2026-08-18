import * as React from "react";

import { JenosizeUIProvider, ToastProvider } from "../src";

import { bySlug } from "./components-registry";
import { Shell } from "./layout/Shell";
import { NotFoundPage } from "./pages/NotFoundPage";
import { OverviewPage } from "./pages/OverviewPage";
import { RouterLink, useRoute } from "./router";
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
            <React.Suspense fallback={<div className="text-sm text-tertiary">Loading…</div>}>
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
  const route = useRoute();
  const { title, wide, element } = resolveRoute(route);

  return (
    /* `link` is what keeps the playground a single-page app now that the URL is a real path: every
       href the library renders — a nav row, a breadcrumb, a menu item — would otherwise be a full
       document load. See `RouterLink` and `docs/link-policy.md`. */
    <JenosizeUIProvider link={RouterLink}>
      {/* The single provider, but with its props held in state so the Toast page's
          provider playground can drive them live (see ./toast-config). */}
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
    </JenosizeUIProvider>
  );
}
