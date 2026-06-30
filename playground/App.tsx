import * as React from "react";

import { ToastProvider } from "../src";

import { bySlug } from "./components-registry";
import { Shell } from "./layout/Shell";
import { LegacyShowcase } from "./pages/_legacy/LegacyShowcase";
import { NotFoundPage } from "./pages/NotFoundPage";
import { OverviewPage } from "./pages/OverviewPage";
import { useHashRoute } from "./router";

function resolveRoute(route: string): { title: string; element: React.ReactNode } {
  if (route === "/") return { title: "Overview", element: <OverviewPage /> };
  if (route === "/legacy") return { title: "All (legacy)", element: <LegacyShowcase /> };

  const match = route.match(/^\/components\/(.+)$/);
  const slug = match?.[1];
  if (slug) {
    const entry = bySlug.get(slug);
    if (entry) {
      const Page = entry.page;
      return { title: entry.title, element: <Page /> };
    }
  }

  return { title: "Not found", element: <NotFoundPage /> };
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
